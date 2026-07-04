from snaptrade_client.models import Position, PositionSymbol, UniversalSymbol

def print_meta_properties(cls):
    print(f"=== {cls.__name__} ===")
    if hasattr(cls, "MetaOapg") and hasattr(cls.MetaOapg, "properties"):
        p = cls.MetaOapg.properties
        for k in dir(p):
            if not k.startswith("_"):
                prop_val = getattr(p, k)
                print(f"  {k}: {prop_val}")

print_meta_properties(Position)
print_meta_properties(PositionSymbol)
print_meta_properties(UniversalSymbol)
