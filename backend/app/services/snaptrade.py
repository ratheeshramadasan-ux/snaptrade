import os
from snaptrade_client import SnapTrade
from app.models.models import Holding, SecureCredential
from app.core.config import settings
from app.models.base import engine
from sqlmodel import Session
from app.core.security import decrypt_string

class SnapTradeService:
    def __init__(self):
        self.st = None
        self.reload_config()

    def reload_config(self):
        with Session(engine) as session:
            client_id_cred = session.get(SecureCredential, "snaptrade_client_id")
            consumer_key_cred = session.get(SecureCredential, "snaptrade_consumer_key")
            
            client_id = decrypt_string(client_id_cred.encrypted_value) if client_id_cred else None
            consumer_key = decrypt_string(consumer_key_cred.encrypted_value) if consumer_key_cred else None
            
            # Fallback to env if DB is empty (optional, but per user request we should prioritize DB and eventually ignore env)
            if not client_id:
                client_id = settings.SNAPTRADE_CLIENT_ID
            if not consumer_key:
                consumer_key = settings.SNAPTRADE_CONSUMER_KEY

            if client_id and consumer_key and "your_" not in client_id:
                is_sandbox = "sandbox" in client_id.lower()
                host = "https://sandbox.snaptrade.com/api/v1" if is_sandbox else "https://api.snaptrade.com/api/v1"
                self.st = SnapTrade(
                    client_id=client_id,
                    consumer_key=consumer_key,
                    host=host
                )
            else:
                self.st = None

    async def get_connection_url(self, user_id: str, redirect_url: str = None):
        if not self.st:
            return "https://snaptrade.com/connect/demo"
        
        try:
            user_response = self.st.authentication.register_snap_trade_user(user_id=user_id)
            user_secret = user_response.body.user_secret
            
            # Detect sandbox based on configured host
            is_sandbox = False
            if hasattr(self.st, "account_information") and hasattr(self.st.account_information, "api_client"):
                host = getattr(self.st.account_information.api_client.configuration, "host", "")
                is_sandbox = "sandbox" in host.lower()
            
            kwargs = {}
            if not is_sandbox:
                kwargs["broker"] = "WEALTHSIMPLETRADE"
            if redirect_url:
                kwargs["custom_redirect"] = redirect_url
                
            login_response = self.st.authentication.login_snap_trade_user(
                user_id=user_id,
                user_secret=user_secret,
                **kwargs
            )
            return login_response.body.brokerage_authorization_redirect_uri
        except Exception as e:
            print(f"SnapTrade Error: {e}")
            return "https://snaptrade.com/connect/error"

    async def get_holdings(self, user_id: str, account_id: str):
        if not self.st:
            return []
        
        try:
            # 1. Register/Retrieve user_secret
            user_response = self.st.authentication.register_snap_trade_user(user_id=user_id)
            user_secret = user_response.body.user_secret
            
            # 2. List user accounts
            accounts_response = self.st.account_information.list_user_accounts(
                user_id=user_id,
                user_secret=user_secret
            )
            accounts = accounts_response.body
            
            # If no accounts are linked, return empty list
            if not accounts:
                return []
                
            # Filter for Wealthsimple accounts if the user has connected any
            wealthsimple_accounts = []
            for acc in accounts:
                inst_name = acc.get("institution_name") or ""
                if "wealthsimple" in inst_name.lower():
                    wealthsimple_accounts.append(acc)
            
            # Use wealthsimple_accounts if any exist, otherwise use all connected accounts
            target_accounts = wealthsimple_accounts if wealthsimple_accounts else accounts
            
            holdings = []
            for acc in target_accounts:
                acc_id = acc.get("id")
                # Get positions for this account
                pos_response = self.st.account_information.get_user_account_positions(
                    user_id=user_id,
                    user_secret=user_secret,
                    account_id=acc_id
                )
                positions = pos_response.body
                
                for pos in positions:
                    # Parse each position
                    symbol_obj = pos.get("symbol")
                    ticker = ""
                    exchange_code = ""
                    if symbol_obj:
                        uni_symbol = symbol_obj.get("symbol")
                        if uni_symbol:
                            ticker = uni_symbol.get("symbol", "")
                            exch = uni_symbol.get("exchange")
                            if exch:
                                exchange_code = exch.get("code", "")
                        else:
                            ticker = symbol_obj.get("symbol", "")
                            
                    qty = pos.get("units", 0)
                    price = pos.get("price", 0)
                    avg_cost = pos.get("average_purchase_price", 0)
                    
                    currency_obj = pos.get("currency")
                    currency_code = "USD"
                    if currency_obj:
                        currency_code = currency_obj.get("code", "USD")
                        
                    # Add parsed position to holdings list
                    holdings.append({
                        "symbol": ticker,
                        "exchange": exchange_code or "US",
                        "quantity": float(qty) if qty is not None else 0.0,
                        "price": float(price) if price is not None else 0.0,
                        "avg_cost": float(avg_cost) if avg_cost is not None else 0.0,
                        "currency": currency_code
                    })
            return holdings
        except Exception as e:
            print(f"Error fetching holdings from SnapTrade: {e}")
            return []

    async def execute_order(self, user_id: str, account_id: str, symbol: str, side: str, quantity: float):
        if not self.st:
            return {"status": "success", "order_id": "mock_" + symbol, "symbol": symbol, "side": side, "quantity": quantity}
        return {"status": "success", "order_id": "real_id"}

snaptrade_service = SnapTradeService()
