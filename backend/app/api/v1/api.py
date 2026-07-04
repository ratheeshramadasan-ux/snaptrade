from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from typing import Optional
import csv
import io
import os
import json
from app.services.snaptrade import snaptrade_service
from app.services.ai_advisor import ai_advisor
from app.services.market_data import market_data_service

api_router = APIRouter()

IMPORT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def get_import_path(user_id: str) -> str:
    return os.path.join(IMPORT_DIR, f"imported_portfolio_{user_id}.json")

async def get_currency_rates() -> dict:
    rates = {"USD": 1.0, "CAD": 1.37, "INR": 83.3}  # Standard fallback rates
    try:
        import yfinance as yf
        import asyncio
        # Download USDCAD=X and USDINR=X from yfinance
        data = await asyncio.to_thread(yf.download, ["USDCAD=X", "USDINR=X"], period="5d", interval="1d", progress=False)
        if data is not None and not data.empty:
            last_row = data.iloc[-1]
            for col in data.columns:
                col_str = str(col).upper()
                if "USDCAD=X" in col_str:
                    val = float(data[col].dropna().iloc[-1])
                    if val > 0:
                        rates["CAD"] = val
                elif "USDINR=X" in col_str:
                    val = float(data[col].dropna().iloc[-1])
                    if val > 0:
                        rates["INR"] = val
    except Exception as e:
        print(f"Error fetching currency rates: {e}")
    return rates

def convert_value(val: float, source_curr: str, target_curr: str, rates: dict) -> float:
    try:
        val = float(val)
    except (ValueError, TypeError):
        return 0.0
    if source_curr == target_curr:
        return val
    source_rate = rates.get(source_curr, 1.0)
    target_rate = rates.get(target_curr, 1.0)
    # Convert to USD first, then to target
    usd_val = val / source_rate
    return usd_val * target_rate

def parse_csv_holdings(contents: bytes) -> list[dict]:
    try:
        decoded = contents.decode("utf-8-sig")  # utf-8-sig handles BOM
    except UnicodeDecodeError:
        decoded = contents.decode("latin-1")
        
    # Normalize Mac/Windows/Linux line endings (\r\n or \r to \n)
    decoded = decoded.replace('\r\n', '\n').replace('\r', '\n')
    
    # Detect delimiter based on first line content
    lines = decoded.splitlines()
    first_line = lines[0] if lines else ""
    delimiter = ","
    if ";" in first_line and "," not in first_line:
        delimiter = ";"
    elif "\t" in first_line:
        delimiter = "\t"
        
    print(f"CSV Parser: Detected delimiter {repr(delimiter)} in first line: {repr(first_line[:100])}")
        
    reader = csv.reader(io.StringIO(decoded), delimiter=delimiter)
    rows = list(reader)
    if not rows:
        print("CSV Parser: Empty file or no rows read.")
        return []
        
    # Standardize headers
    headers = [h.strip().replace('"', '').replace("'", "") for h in rows[0]]
    print("CSV Parser: Cleaned headers:", headers)
    data_rows = rows[1:]
    
    def find_key(possible_names):
        # 1. Exact match first (stripped, lowercase)
        for name in possible_names:
            for idx, h in enumerate(headers):
                if h.lower() == name.lower():
                    return idx
        # 2. Substring match (name inside header)
        for name in possible_names:
            for idx, h in enumerate(headers):
                if name.lower() in h.lower():
                    return idx
        return None
        
    symbol_idx = find_key(['symbol', 'ticker', 'sec symbol', 'security symbol', 'code'])
    qty_idx = find_key(['quantity', 'qty', 'shares', 'units', 'number of shares'])
    avg_cost_idx = find_key(['avg cost', 'avg_cost', 'average cost', 'average purchase price', 'avg price', 'purchase price', 'cost price'])
    book_value_idx = find_key(['book value (native)', 'book value (cad)', 'book value (market)', 'book value', 'cost basis', 'total cost', 'total book value'])
    exchange_idx = find_key(['exchange mic', 'exchange', 'exch', 'market', 'exchange_mic'])
    currency_idx = find_key(['market price currency', 'book value currency (native)', 'book value currency (market)', 'currency', 'curr', 'currency code', 'book value currency (cad)'])
    name_idx = find_key(['name', 'security name', 'description', 'account name'])
    
    print(f"CSV Parser Index Mapping -> Symbol: {symbol_idx}, Qty: {qty_idx}, AvgCost: {avg_cost_idx}, BookVal: {book_value_idx}, Exch: {exchange_idx}, Currency: {currency_idx}")
    
    if symbol_idx is None or qty_idx is None:
        raise ValueError(f"CSV must contain at least 'Symbol' and 'Quantity' columns. Found headers: {headers}")
        
    holdings = []
    for row in data_rows:
        if not row or len(row) <= max(symbol_idx, qty_idx):
            continue
            
        symbol = row[symbol_idx].strip().upper()
        if not symbol:
            continue
            
        try:
            quantity = float(row[qty_idx].replace(',', '').strip())
        except ValueError:
            continue
            
        if quantity <= 0:
            continue
            
        avg_cost = 0.0
        if avg_cost_idx is not None and len(row) > avg_cost_idx and row[avg_cost_idx].strip():
            try:
                avg_cost = float(row[avg_cost_idx].replace('$', '').replace(',', '').strip())
            except ValueError:
                pass
                
        if avg_cost <= 0.0 and book_value_idx is not None and len(row) > book_value_idx and row[book_value_idx].strip():
            try:
                book_val = float(row[book_value_idx].replace('$', '').replace(',', '').strip())
                avg_cost = book_val / quantity
            except ValueError:
                pass
                
        exchange_val = ""
        if exchange_idx is not None and len(row) > exchange_idx:
            exchange_val = row[exchange_idx].strip().upper()
            
        # Exchange MIC mapping
        if exchange_val in ["XTSE", "XTSX", "TSX"] and not (symbol.endswith(".TO") or symbol.endswith(".V")):
            symbol = symbol + ".TO"
        elif exchange_val in ["XNSE", "XBOM", "NSE", "BSE"] and not (symbol.endswith(".NS") or symbol.endswith(".BO")):
            symbol = symbol + ".NS"
            
        currency_val = ""
        if currency_idx is not None and len(row) > currency_idx:
            currency_val = row[currency_idx].strip().upper()
            
        if currency_val not in ["USD", "CAD", "INR"]:
            if symbol.endswith(".NS") or symbol.endswith(".BO"):
                currency_val = "INR"
            elif symbol.endswith(".TO") or symbol.endswith(".V"):
                currency_val = "CAD"
            else:
                currency_val = "USD"
            
        sec_name = symbol
        if name_idx is not None and len(row) > name_idx:
            sec_name = row[name_idx].strip()
            
        holdings.append({
            "symbol": symbol,
            "name": sec_name,
            "exchange": exchange_val or ("US" if not '.' in symbol else symbol.split('.')[1]),
            "quantity": quantity,
            "avg_cost": avg_cost,
            "currency": currency_val,
            "price": 0.0,
            "source": "Imported"
        })
        
    return holdings

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

@api_router.get("/recommendations")
async def get_recommendations():
    return await ai_advisor.get_recommendations()

@api_router.get("/market/overview")
async def get_market_overview():
    return await market_data_service.get_market_overview()

from pydantic import BaseModel

class SymbolList(BaseModel):
    symbols: list[str]

@api_router.post("/market/quotes")
async def get_market_quotes(data: SymbolList):
    return await market_data_service.get_quotes(data.symbols)

@api_router.get("/market/details/{symbol}")
async def get_ticker_details(symbol: str, timeframe: str = "D"):
    return await market_data_service.get_ticker_details(symbol, timeframe)

@api_router.get("/market/volume-gainers")
async def get_volume_gainers():
    return await market_data_service.get_volume_gainers()

@api_router.get("/market/news/{symbol}")
async def get_ticker_news(symbol: str):
    return await market_data_service.get_ticker_news(symbol)



@api_router.get("/connect/{user_id}")
async def get_connect_url(user_id: str, redirect_url: Optional[str] = None):
    url = await snaptrade_service.get_connection_url(user_id, redirect_url)
    return {"url": url}

@api_router.post("/portfolio/import-csv/{user_id}")
async def import_portfolio_csv(user_id: str, file: UploadFile = File(...)):
    try:
        contents = await file.read()
        holdings = parse_csv_holdings(contents)
        
        # Save to file
        import_path = get_import_path(user_id)
        with open(import_path, 'w') as f:
            json.dump(holdings, f, indent=2)
            
        print(f"CSV Import: Successfully imported {len(holdings)} holdings for user {user_id}")
        return {"status": "success", "holdings_count": len(holdings)}
    except ValueError as ve:
        print(f"CSV Import Validation Error: {ve}")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))
    except Exception as e:
        import traceback
        print("CSV Import System Error:")
        traceback.print_exc()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to import CSV: {str(e)}")

@api_router.delete("/portfolio/import-csv/{user_id}")
async def delete_portfolio_csv(user_id: str):
    try:
        import_path = get_import_path(user_id)
        if os.path.exists(import_path):
            os.remove(import_path)
            return {"status": "success", "message": "Imported CSV portfolio removed."}
        return {"status": "success", "message": "No CSV portfolio to remove."}
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))

@api_router.get("/portfolio/{user_id}")
async def get_portfolio(user_id: str, currency: str = "CAD"):
    try:
        # Load SnapTrade holdings
        holdings = await snaptrade_service.get_holdings(user_id, "default_account")
        
        # Load CSV holdings if present
        csv_holdings = []
        import_path = get_import_path(user_id)
        if os.path.exists(import_path):
            try:
                with open(import_path, 'r') as f:
                    csv_holdings = json.load(f)
            except Exception as e:
                print(f"Error reading CSV holdings file: {e}")
                
        # Merge holdings
        merged_dict = {}
        for h in holdings:
            symbol = h.get("symbol", "")
            merged_dict[symbol] = {
                "symbol": symbol,
                "exchange": h.get("exchange", "US"),
                "quantity": float(h.get("quantity", 0.0)),
                "avg_cost": float(h.get("avg_cost", 0.0)),
                "currency": h.get("currency", "USD"),
                "price": float(h.get("price", 0.0)),
                "name": h.get("name", symbol),
                "source": "Synced"
            }
            
        for ch in csv_holdings:
            symbol = ch.get("symbol", "")
            if symbol in merged_dict:
                sh = merged_dict[symbol]
                total_qty = sh["quantity"] + ch["quantity"]
                if total_qty > 0:
                    weighted_avg = (sh["avg_cost"] * sh["quantity"] + ch["avg_cost"] * ch["quantity"]) / total_qty
                else:
                    weighted_avg = sh["avg_cost"]
                sh["quantity"] = total_qty
                sh["avg_cost"] = weighted_avg
                sh["source"] = "Merged"
            else:
                merged_dict[symbol] = {
                    "symbol": symbol,
                    "exchange": ch.get("exchange", "US"),
                    "quantity": float(ch.get("quantity", 0.0)),
                    "avg_cost": float(ch.get("avg_cost", 0.0)),
                    "currency": ch.get("currency", "USD"),
                    "price": float(ch.get("price", 0.0)),
                    "name": ch.get("name", symbol),
                    "source": "Imported"
                }
                
        merged_holdings = list(merged_dict.values())
        
        # Enrich holdings with live prices in bulk (these are in native currencies)
        if merged_holdings:
            all_symbols = [mh["symbol"] for mh in merged_holdings]
            try:
                quotes = await market_data_service.get_quotes(all_symbols)
                quote_prices = {q["symbol"]: q["price"] for q in quotes if "price" in q}
                for mh in merged_holdings:
                    symbol = mh["symbol"]
                    if symbol in quote_prices:
                        mh["price"] = quote_prices[symbol]
                    elif mh.get("price", 0.0) <= 0.0:
                        mh["price"] = mh.get("avg_cost", 0.0)
            except Exception as e:
                print(f"Error enriching merged holdings: {e}")
                
        # Perform currency conversion
        rates = await get_currency_rates()
        target_currency = currency.strip().upper()
        if target_currency not in ["USD", "CAD", "INR"]:
            target_currency = "CAD"
            
        print(f"Portfolio Currency normalization: target={target_currency}, rates={rates}")
        
        for mh in merged_holdings:
            # Determine native currency of the holding
            h_curr = mh.get("currency", "USD").strip().upper()
            if h_curr not in ["USD", "CAD", "INR"]:
                if mh["symbol"].endswith(".NS") or mh["symbol"].endswith(".BO"):
                    h_curr = "INR"
                elif mh["symbol"].endswith(".TO") or mh["symbol"].endswith(".V"):
                    h_curr = "CAD"
                else:
                    h_curr = "USD"
                    
            mh["native_currency"] = h_curr
            mh["native_price"] = mh.get("price", 0.0)
            mh["native_avg_cost"] = mh.get("avg_cost", 0.0)
            
            # Convert to target currency
            mh["price"] = convert_value(mh.get("price", 0.0), h_curr, target_currency, rates)
            mh["avg_cost"] = convert_value(mh.get("avg_cost", 0.0), h_curr, target_currency, rates)
            mh["currency"] = target_currency
            
        insights = await ai_advisor.get_portfolio_insights(merged_holdings)
        
        # Calculate real value and costs from holdings (now all in target_currency)
        total_value = sum(h.get("price", 0.0) * h.get("quantity", 0.0) for h in merged_holdings)
        total_cost = sum(h.get("avg_cost", 0.0) * h.get("quantity", 0.0) for h in merged_holdings)
        unrealized_gain = total_value - total_cost
        unrealized_gain_pct = (unrealized_gain / total_cost * 100) if total_cost > 0 else 0.0
        
        return {
            "user_id": user_id,
            "holdings": merged_holdings,
            "insights": insights,
            "total_value": total_value,
            "total_cost": total_cost,
            "unrealized_gain": unrealized_gain,
            "unrealized_gain_pct": unrealized_gain_pct,
            "currency": target_currency,
            "rates": rates
        }
    except Exception as e:
        return {
            "user_id": user_id,
            "holdings": [],
            "insights": {"summary": ["Connect your broker or import CSV to see AI insights"], "risk_score": 0.0},
            "total_value": 0.0,
            "total_cost": 0.0,
            "unrealized_gain": 0.0,
            "unrealized_gain_pct": 0.0,
            "error": str(e)
        }

@api_router.get("/signal/{symbol}")
async def get_signal(symbol: str):
    # This would involve rule evaluation and AI analysis
    return {
        "symbol": symbol,
        "signal": "BUY",
        "confidence": 0.82,
        "reasoning": await ai_advisor.explain_movement(symbol)
    }

from sqlmodel import Session, select
from app.models.base import engine
from app.models.models import SecureCredential
from app.core.security import encrypt_string, decrypt_string

@api_router.post("/settings/keys")
async def save_keys(keys: dict):
    with Session(engine) as session:
        client_id = keys.get("client_id")
        consumer_key = keys.get("consumer_key")
        
        if client_id:
            cred = session.get(SecureCredential, "snaptrade_client_id")
            if not cred:
                cred = SecureCredential(id="snaptrade_client_id")
            cred.encrypted_value = encrypt_string(client_id)
            session.add(cred)
            
        if consumer_key:
            cred = session.get(SecureCredential, "snaptrade_consumer_key")
            if not cred:
                cred = SecureCredential(id="snaptrade_consumer_key")
            cred.encrypted_value = encrypt_string(consumer_key)
            session.add(cred)
            
        session.commit()
        # Trigger reload of SnapTrade client
        snaptrade_service.reload_config()
    return {"status": "success"}

@api_router.get("/settings/status")
async def get_settings_status():
    with Session(engine) as session:
        client_id_cred = session.get(SecureCredential, "snaptrade_client_id")
        client_id_exists = client_id_cred is not None
        consumer_key_exists = session.get(SecureCredential, "snaptrade_consumer_key") is not None
        
        is_sandbox = False
        if client_id_cred:
            try:
                decrypted = decrypt_string(client_id_cred.encrypted_value)
                is_sandbox = "sandbox" in decrypted.lower()
            except Exception:
                pass
                
    return {
        "client_id_configured": client_id_exists,
        "consumer_key_configured": consumer_key_exists,
        "is_sandbox": is_sandbox
    }

@api_router.post("/trade")
async def execute_trade(order: dict):
    # Validate and execute
    result = await snaptrade_service.execute_order(
        order.get("user_id"),
        order.get("account_id"),
        order.get("symbol"),
        order.get("side"),
        order.get("quantity")
    )
    return result

@api_router.post("/chat")
async def chat_message(data: dict):
    message = data.get("message", "").lower()
    
    ticker = None
    
    # Check for exact name or symbol matches dynamically
    name_to_ticker = {
        "microsoft": "MSFT", "msft": "MSFT",
        "apple": "AAPL", "aapl": "AAPL",
        "nvidia": "NVDA", "nvda": "NVDA",
        "tesla": "TSLA", "tsla": "TSLA",
        "reliance": "RELIANCE.NS", "reliance.ns": "RELIANCE.NS"
    }
    
    for name, sym in name_to_ticker.items():
        if name in message:
            ticker = sym
            break
            
    # Fallback to scanning for other potential symbols matching the known universes dynamically
    if not ticker:
        import re
        tokens = re.findall(r'\b[a-zA-Z]{1,5}(?:\.[a-zA-Z]{2,3})?\b', message)
        
        all_symbols = set()
        for region in ai_advisor.universes:
            all_symbols.update(ai_advisor.universes[region])
            all_symbols.update(ai_advisor.etf_universes[region])
            
        for token in tokens:
            upper_token = token.upper()
            if upper_token in all_symbols:
                ticker = upper_token
                break
                
    if ticker:
        response_text = await ai_advisor.generate_chat_advice(ticker)
    elif "invest" in message or "5000" in message or "5,000" in message or "portfolio" in message:
        try:
            recs = await ai_advisor.get_recommendations()
            us_st = recs.get("US", {}).get("short_term", [])
            us_lt = recs.get("US", {}).get("long_term", [])
            in_st = recs.get("IN", {}).get("short_term", [])
            
            asset1 = f"{us_st[0]['name']} ({us_st[0]['symbol']})" if us_st else "NVIDIA (NVDA)"
            asset2 = f"{us_lt[0]['name']} ({us_lt[0]['symbol']})" if us_lt else "Microsoft (MSFT)"
            asset3 = f"{in_st[0]['name']} ({in_st[0]['symbol']})" if in_st else "Larsen & Toubro (LT.NS)"
            
            response_text = (
                f"Analyzing your portfolio... ZenithIQ suggests allocating $5,000 across high-conviction assets today based on dynamic scan scores:\n"
                f"1. Accumulate **{asset1}** - $2,000 (Aggressive, AI score of {us_st[0]['ai_score'] if us_st else 92}/100)\n"
                f"2. Accumulate **{asset2}** - $1,500 (Balanced value, high institutional inflow)\n"
                f"3. Allocate to **{asset3}** - $1,500 (Infrastructure buffer to balance tech risk, dynamic sector protection)."
            )
        except Exception as e:
            response_text = "Analyzing your portfolio... ZenithIQ suggests allocating your $5,000 cash balance dynamically across top US technology leaders (40%), defensive value leaders (30%), and international buffers (30%). Please check the 'AI Recommendations' page for today's active buy candidates."
    else:
        response_text = "I am your ZenithIQ AI Broker Assistant. I can help explain market movements, analyze tickers, or advise on portfolio rebalancing. Try asking: 'Why should I buy Microsoft?' or 'Invest $5,000 aggressively into AI stocks'."
        
    return {"response": response_text}

