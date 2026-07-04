import asyncio
from app.services.market_data import market_data_service
from app.services.ai_advisor import ai_advisor

async def main():
    print("=== Testing get_market_overview ===")
    try:
        overview = await market_data_service.get_market_overview()
        for k, v in overview.items():
            print(f"  {k}: {v}")
    except Exception as e:
        print(f"Error in get_market_overview: {e}")

    print("\n=== Testing get_recommendations ===")
    try:
        recs = await ai_advisor.get_recommendations()
        for region in ["US", "CA", "IN"]:
            print(f"Region: {region}")
            for cat in recs[region]:
                print(f"  {cat}: {len(recs[region][cat])} items")
        print(f"Commodities: {len(recs.get('commodities', []))} items")
    except Exception as e:
        print(f"Error in get_recommendations: {e}")

if __name__ == "__main__":
    asyncio.run(main())
