from typing import Optional, List
from datetime import datetime
from uuid import UUID, uuid4
from sqlmodel import SQLModel, Field, Relationship, JSON, Column

class User(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    email: str = Field(unique=True, index=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    accounts: List["BrokerAccount"] = Relationship(back_populates="user")

class BrokerAccount(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    user_id: UUID = Field(foreign_key="user.id")
    broker_name: str
    snaptrade_account_id: str
    country: str
    
    user: User = Relationship(back_populates="accounts")
    holdings: List["Holding"] = Relationship(back_populates="account")

class Holding(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    account_id: UUID = Field(foreign_key="brokeraccount.id")
    symbol: str
    exchange: str
    quantity: float
    avg_cost: float
    currency: str
    
    account: BrokerAccount = Relationship(back_populates="holdings")

class PriceHistory(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    symbol: str = Field(index=True)
    timestamp: datetime = Field(default_factory=datetime.utcnow, index=True)
    open: float
    high: float
    low: float
    close: float
    volume: int

class NewsEvent(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    symbol: str = Field(index=True)
    headline: str
    sentiment: float
    impact_score: float
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class TradingRule(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    user_id: UUID = Field(foreign_key="user.id")
    rule_json: dict = Field(default={}, sa_column=Column(JSON))
    enabled: bool = Field(default=True)

class Trade(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    symbol: str
    side: str # BUY / SELL
    quantity: float
    price: float
    status: str # PENDING / COMPLETED / FAILED
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class SecureCredential(SQLModel, table=True):
    id: str = Field(primary_key=True) # e.g. "snaptrade_client_id"
    encrypted_value: str
    updated_at: datetime = Field(default_factory=datetime.utcnow)

