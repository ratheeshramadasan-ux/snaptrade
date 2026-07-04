from typing import Dict, Any

class RuleEngine:
    def evaluate(self, rule: Dict[str, Any], context: Dict[str, Any]) -> bool:
        """
        Evaluates a rule against the current market/portfolio context.
        Rule Example: {"symbol": "AAPL", "conditions": {"rsi": "< 30", "price_drop_5d": "> 3"}}
        """
        symbol = rule.get("symbol")
        conditions = rule.get("conditions", {})
        
        # In a real app, this would use a robust DSL parser
        # For now, we'll evaluate a few common conditions
        for key, condition in conditions.items():
            if key == "rsi":
                val = context.get("rsi")
                if not self._eval_expression(val, condition):
                    return False
            elif key == "price_drop_5d":
                val = context.get("price_drop_5d")
                if not self._eval_expression(val, condition):
                    return False
                    
        return True

    def _eval_expression(self, value: float, expression: str) -> bool:
        try:
            op, limit = expression.split(' ')
            limit = float(limit)
            if op == '<': return value < limit
            if op == '>': return value > limit
            if op == '<=': return value <= limit
            if op == '>=': return value >= limit
            if op == '==': return value == limit
        except:
            return False
        return False

rule_engine = RuleEngine()
