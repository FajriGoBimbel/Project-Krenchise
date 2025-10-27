from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
SECRET_KEY = os.environ.get('JWT_SECRET', 'krenchise-secret-key-2025')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440  # 24 hours

security = HTTPBearer()

app = FastAPI()
api_router = APIRouter(prefix="/api")

# ==================== Models ====================

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: str  # admin_pusat, admin_upc, staff_counter
    upc_id: Optional[str] = None
    counter_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str
    upc_id: Optional[str] = None
    counter_id: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class UPC(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: str  # pusat, non_pusat
    address: str
    phone: str
    stock: Dict[str, int] = Field(default_factory=dict)  # {item_id: quantity}
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UPCCreate(BaseModel):
    name: str
    type: str
    address: str
    phone: str

class Counter(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    upc_id: str
    address: str
    phone: str
    stock: Dict[str, int] = Field(default_factory=dict)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CounterCreate(BaseModel):
    name: str
    upc_id: str
    address: str
    phone: str

class Category(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CategoryCreate(BaseModel):
    name: str
    description: str

class Item(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category_id: str
    unit: str
    base_price: float
    description: str
    min_stock: int = 10
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ItemCreate(BaseModel):
    name: str
    category_id: str
    unit: str
    base_price: float
    description: str
    min_stock: int = 10

class StockRequestItem(BaseModel):
    item_id: str
    item_name: str
    quantity: int
    unit: str

class StockRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    from_type: str  # counter, upc
    from_id: str
    from_name: str
    to_type: str  # upc
    to_id: str
    to_name: str
    items: List[StockRequestItem]
    status: str  # pending, approved, rejected, delivered
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StockRequestCreate(BaseModel):
    from_type: str
    from_id: str
    to_id: str
    items: List[StockRequestItem]
    notes: Optional[str] = None

class StockRequestUpdate(BaseModel):
    status: str
    notes: Optional[str] = None

class Transaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: str  # stock_in, stock_out, sale
    from_id: str
    from_name: str
    to_id: str
    to_name: str
    items: List[StockRequestItem]
    total_amount: float
    date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TransactionCreate(BaseModel):
    type: str
    from_id: str
    from_name: str
    to_id: str
    to_name: str
    items: List[StockRequestItem]
    total_amount: float

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    message: str
    type: str  # info, warning, success, error
    read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class NotificationCreate(BaseModel):
    user_id: str
    message: str
    type: str

# ==================== Auth Utils ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> User:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user_doc = await db.users.find_one({"email": email}, {"_id": 0})
        if user_doc is None:
            raise HTTPException(status_code=401, detail="User not found")
        
        if isinstance(user_doc.get('created_at'), str):
            user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
        
        return User(**user_doc)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except Exception as e:
        raise HTTPException(status_code=401, detail="Invalid token")

# ==================== Auth Routes ====================

@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_dict = user_data.model_dump(exclude={'password'})
    user_obj = User(**user_dict)
    
    doc = user_obj.model_dump()
    doc['password_hash'] = hash_password(user_data.password)
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    
    access_token = create_access_token({"sub": user_obj.email})
    return Token(access_token=access_token, token_type="bearer", user=user_obj)

@api_router.post("/auth/login", response_model=Token)
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not verify_password(credentials.password, user_doc['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    user_doc.pop('password_hash', None)
    user = User(**user_doc)
    
    access_token = create_access_token({"sub": user.email})
    return Token(access_token=access_token, token_type="bearer", user=user)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# ==================== UPC Routes ====================

@api_router.post("/upcs", response_model=UPC)
async def create_upc(upc_data: UPCCreate, current_user: User = Depends(get_current_user)):
    upc = UPC(**upc_data.model_dump())
    doc = upc.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.upcs.insert_one(doc)
    return upc

@api_router.get("/upcs", response_model=List[UPC])
async def get_upcs(current_user: User = Depends(get_current_user)):
    upcs = await db.upcs.find({}, {"_id": 0}).to_list(1000)
    for upc in upcs:
        if isinstance(upc.get('created_at'), str):
            upc['created_at'] = datetime.fromisoformat(upc['created_at'])
    return upcs

@api_router.get("/upcs/{upc_id}", response_model=UPC)
async def get_upc(upc_id: str, current_user: User = Depends(get_current_user)):
    upc = await db.upcs.find_one({"id": upc_id}, {"_id": 0})
    if not upc:
        raise HTTPException(status_code=404, detail="UPC not found")
    if isinstance(upc.get('created_at'), str):
        upc['created_at'] = datetime.fromisoformat(upc['created_at'])
    return UPC(**upc)

@api_router.put("/upcs/{upc_id}", response_model=UPC)
async def update_upc(upc_id: str, upc_data: UPCCreate, current_user: User = Depends(get_current_user)):
    existing = await db.upcs.find_one({"id": upc_id})
    if not existing:
        raise HTTPException(status_code=404, detail="UPC not found")
    
    update_data = upc_data.model_dump()
    await db.upcs.update_one({"id": upc_id}, {"$set": update_data})
    
    updated = await db.upcs.find_one({"id": upc_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return UPC(**updated)

@api_router.delete("/upcs/{upc_id}")
async def delete_upc(upc_id: str, current_user: User = Depends(get_current_user)):
    result = await db.upcs.delete_one({"id": upc_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="UPC not found")
    return {"message": "UPC deleted successfully"}

# ==================== Counter Routes ====================

@api_router.post("/counters", response_model=Counter)
async def create_counter(counter_data: CounterCreate, current_user: User = Depends(get_current_user)):
    counter = Counter(**counter_data.model_dump())
    doc = counter.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.counters.insert_one(doc)
    return counter

@api_router.get("/counters", response_model=List[Counter])
async def get_counters(upc_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    query = {"upc_id": upc_id} if upc_id else {}
    counters = await db.counters.find(query, {"_id": 0}).to_list(1000)
    for counter in counters:
        if isinstance(counter.get('created_at'), str):
            counter['created_at'] = datetime.fromisoformat(counter['created_at'])
    return counters

@api_router.get("/counters/{counter_id}", response_model=Counter)
async def get_counter(counter_id: str, current_user: User = Depends(get_current_user)):
    counter = await db.counters.find_one({"id": counter_id}, {"_id": 0})
    if not counter:
        raise HTTPException(status_code=404, detail="Counter not found")
    if isinstance(counter.get('created_at'), str):
        counter['created_at'] = datetime.fromisoformat(counter['created_at'])
    return Counter(**counter)

@api_router.put("/counters/{counter_id}", response_model=Counter)
async def update_counter(counter_id: str, counter_data: CounterCreate, current_user: User = Depends(get_current_user)):
    existing = await db.counters.find_one({"id": counter_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Counter not found")
    
    update_data = counter_data.model_dump()
    await db.counters.update_one({"id": counter_id}, {"$set": update_data})
    
    updated = await db.counters.find_one({"id": counter_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return Counter(**updated)

@api_router.delete("/counters/{counter_id}")
async def delete_counter(counter_id: str, current_user: User = Depends(get_current_user)):
    result = await db.counters.delete_one({"id": counter_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Counter not found")
    return {"message": "Counter deleted successfully"}

# ==================== Category Routes ====================

@api_router.post("/categories", response_model=Category)
async def create_category(cat_data: CategoryCreate, current_user: User = Depends(get_current_user)):
    category = Category(**cat_data.model_dump())
    doc = category.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.categories.insert_one(doc)
    return category

@api_router.get("/categories", response_model=List[Category])
async def get_categories(current_user: User = Depends(get_current_user)):
    categories = await db.categories.find({}, {"_id": 0}).to_list(1000)
    for cat in categories:
        if isinstance(cat.get('created_at'), str):
            cat['created_at'] = datetime.fromisoformat(cat['created_at'])
    return categories

@api_router.delete("/categories/{category_id}")
async def delete_category(category_id: str, current_user: User = Depends(get_current_user)):
    result = await db.categories.delete_one({"id": category_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Category not found")
    return {"message": "Category deleted successfully"}

# ==================== Item Routes ====================

@api_router.post("/items", response_model=Item)
async def create_item(item_data: ItemCreate, current_user: User = Depends(get_current_user)):
    item = Item(**item_data.model_dump())
    doc = item.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.items.insert_one(doc)
    return item

@api_router.get("/items", response_model=List[Item])
async def get_items(category_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    query = {"category_id": category_id} if category_id else {}
    items = await db.items.find(query, {"_id": 0}).to_list(1000)
    for item in items:
        if isinstance(item.get('created_at'), str):
            item['created_at'] = datetime.fromisoformat(item['created_at'])
    return items

@api_router.get("/items/{item_id}", response_model=Item)
async def get_item(item_id: str, current_user: User = Depends(get_current_user)):
    item = await db.items.find_one({"id": item_id}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    if isinstance(item.get('created_at'), str):
        item['created_at'] = datetime.fromisoformat(item['created_at'])
    return Item(**item)

@api_router.put("/items/{item_id}", response_model=Item)
async def update_item(item_id: str, item_data: ItemCreate, current_user: User = Depends(get_current_user)):
    existing = await db.items.find_one({"id": item_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Item not found")
    
    update_data = item_data.model_dump()
    await db.items.update_one({"id": item_id}, {"$set": update_data})
    
    updated = await db.items.find_one({"id": item_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return Item(**updated)

@api_router.delete("/items/{item_id}")
async def delete_item(item_id: str, current_user: User = Depends(get_current_user)):
    result = await db.items.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"message": "Item deleted successfully"}

# ==================== Stock Request Routes ====================

@api_router.post("/stock-requests", response_model=StockRequest)
async def create_stock_request(req_data: StockRequestCreate, current_user: User = Depends(get_current_user)):
    # Get from and to names
    from_name = ""
    to_name = ""
    to_type = "upc"
    
    if req_data.from_type == "counter":
        from_doc = await db.counters.find_one({"id": req_data.from_id})
        from_name = from_doc['name'] if from_doc else "Unknown"
    else:
        from_doc = await db.upcs.find_one({"id": req_data.from_id})
        from_name = from_doc['name'] if from_doc else "Unknown"
    
    to_doc = await db.upcs.find_one({"id": req_data.to_id})
    to_name = to_doc['name'] if to_doc else "Unknown"
    
    stock_req = StockRequest(
        from_type=req_data.from_type,
        from_id=req_data.from_id,
        from_name=from_name,
        to_type=to_type,
        to_id=req_data.to_id,
        to_name=to_name,
        items=req_data.items,
        status="pending",
        notes=req_data.notes
    )
    
    doc = stock_req.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    
    await db.stock_requests.insert_one(doc)
    
    # Create notification for the receiver
    notif = Notification(
        user_id=req_data.to_id,
        message=f"Permintaan stok baru dari {from_name}",
        type="info"
    )
    notif_doc = notif.model_dump()
    notif_doc['created_at'] = notif_doc['created_at'].isoformat()
    await db.notifications.insert_one(notif_doc)
    
    return stock_req

@api_router.get("/stock-requests", response_model=List[StockRequest])
async def get_stock_requests(
    status: Optional[str] = None,
    from_id: Optional[str] = None,
    to_id: Optional[str] = None,
    current_user: User = Depends(get_current_user)
):
    query = {}
    if status:
        query['status'] = status
    if from_id:
        query['from_id'] = from_id
    if to_id:
        query['to_id'] = to_id
    
    requests = await db.stock_requests.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for req in requests:
        if isinstance(req.get('created_at'), str):
            req['created_at'] = datetime.fromisoformat(req['created_at'])
        if isinstance(req.get('updated_at'), str):
            req['updated_at'] = datetime.fromisoformat(req['updated_at'])
    return requests

@api_router.put("/stock-requests/{request_id}/approve", response_model=StockRequest)
async def approve_stock_request(request_id: str, current_user: User = Depends(get_current_user)):
    req = await db.stock_requests.find_one({"id": request_id})
    if not req:
        raise HTTPException(status_code=404, detail="Stock request not found")
    
    update_data = {
        "status": "approved",
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.stock_requests.update_one({"id": request_id}, {"$set": update_data})
    
    # Create notification
    notif = Notification(
        user_id=req['from_id'],
        message=f"Permintaan stok Anda telah disetujui",
        type="success"
    )
    notif_doc = notif.model_dump()
    notif_doc['created_at'] = notif_doc['created_at'].isoformat()
    await db.notifications.insert_one(notif_doc)
    
    updated = await db.stock_requests.find_one({"id": request_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    if isinstance(updated.get('updated_at'), str):
        updated['updated_at'] = datetime.fromisoformat(updated['updated_at'])
    return StockRequest(**updated)

@api_router.put("/stock-requests/{request_id}/reject", response_model=StockRequest)
async def reject_stock_request(request_id: str, notes: Optional[str] = None, current_user: User = Depends(get_current_user)):
    req = await db.stock_requests.find_one({"id": request_id})
    if not req:
        raise HTTPException(status_code=404, detail="Stock request not found")
    
    update_data = {
        "status": "rejected",
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    if notes:
        update_data['notes'] = notes
    
    await db.stock_requests.update_one({"id": request_id}, {"$set": update_data})
    
    # Create notification
    notif = Notification(
        user_id=req['from_id'],
        message=f"Permintaan stok Anda ditolak",
        type="error"
    )
    notif_doc = notif.model_dump()
    notif_doc['created_at'] = notif_doc['created_at'].isoformat()
    await db.notifications.insert_one(notif_doc)
    
    updated = await db.stock_requests.find_one({"id": request_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    if isinstance(updated.get('updated_at'), str):
        updated['updated_at'] = datetime.fromisoformat(updated['updated_at'])
    return StockRequest(**updated)

@api_router.put("/stock-requests/{request_id}/deliver", response_model=StockRequest)
async def deliver_stock_request(request_id: str, current_user: User = Depends(get_current_user)):
    req = await db.stock_requests.find_one({"id": request_id})
    if not req:
        raise HTTPException(status_code=404, detail="Stock request not found")
    
    if req['status'] != 'approved':
        raise HTTPException(status_code=400, detail="Request must be approved first")
    
    # Update stock quantities
    for item in req['items']:
        item_id = item['item_id']
        quantity = item['quantity']
        
        # Reduce stock from sender (to_id in request = sender of actual stock)
        if req['to_type'] == 'upc':
            await db.upcs.update_one(
                {"id": req['to_id']},
                {"$inc": {f"stock.{item_id}": -quantity}}
            )
        
        # Add stock to receiver (from_id in request = receiver of actual stock)
        if req['from_type'] == 'counter':
            await db.counters.update_one(
                {"id": req['from_id']},
                {"$inc": {f"stock.{item_id}": quantity}}
            )
        else:
            await db.upcs.update_one(
                {"id": req['from_id']},
                {"$inc": {f"stock.{item_id}": quantity}}
            )
    
    update_data = {
        "status": "delivered",
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.stock_requests.update_one({"id": request_id}, {"$set": update_data})
    
    # Create notification
    notif = Notification(
        user_id=req['from_id'],
        message=f"Stok telah dikirim dan diterima",
        type="success"
    )
    notif_doc = notif.model_dump()
    notif_doc['created_at'] = notif_doc['created_at'].isoformat()
    await db.notifications.insert_one(notif_doc)
    
    # Create transaction record
    item_doc = await db.items.find_one({"id": req['items'][0]['item_id']})
    total = sum([item['quantity'] * (item_doc.get('base_price', 0) if item_doc else 0) for item in req['items']])
    
    trans = Transaction(
        type="stock_transfer",
        from_id=req['to_id'],
        from_name=req['to_name'],
        to_id=req['from_id'],
        to_name=req['from_name'],
        items=req['items'],
        total_amount=total
    )
    trans_doc = trans.model_dump()
    trans_doc['date'] = trans_doc['date'].isoformat()
    await db.transactions.insert_one(trans_doc)
    
    updated = await db.stock_requests.find_one({"id": request_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    if isinstance(updated.get('updated_at'), str):
        updated['updated_at'] = datetime.fromisoformat(updated['updated_at'])
    return StockRequest(**updated)

# ==================== Transaction Routes ====================

@api_router.post("/transactions", response_model=Transaction)
async def create_transaction(trans_data: TransactionCreate, current_user: User = Depends(get_current_user)):
    trans = Transaction(**trans_data.model_dump())
    doc = trans.model_dump()
    doc['date'] = doc['date'].isoformat()
    await db.transactions.insert_one(doc)
    return trans

@api_router.get("/transactions", response_model=List[Transaction])
async def get_transactions(current_user: User = Depends(get_current_user)):
    transactions = await db.transactions.find({}, {"_id": 0}).sort("date", -1).to_list(1000)
    for trans in transactions:
        if isinstance(trans.get('date'), str):
            trans['date'] = datetime.fromisoformat(trans['date'])
    return transactions

# ==================== Dashboard Routes ====================

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: User = Depends(get_current_user)):
    total_upcs = await db.upcs.count_documents({})
    total_counters = await db.counters.count_documents({})
    total_items = await db.items.count_documents({})
    pending_requests = await db.stock_requests.count_documents({"status": "pending"})
    
    # Get recent transactions
    recent_trans = await db.transactions.find({}, {"_id": 0}).sort("date", -1).limit(5).to_list(5)
    
    # Calculate total revenue (mock data for now)
    total_revenue = sum([t.get('total_amount', 0) for t in recent_trans])
    
    return {
        "total_upcs": total_upcs,
        "total_counters": total_counters,
        "total_items": total_items,
        "pending_requests": pending_requests,
        "total_revenue": total_revenue,
        "recent_transactions": recent_trans
    }

@api_router.get("/dashboard/analytics")
async def get_analytics(current_user: User = Depends(get_current_user)):
    # Get stock requests by status
    pipeline_status = [
        {"$group": {"_id": "$status", "count": {"$sum": 1}}}
    ]
    requests_by_status = await db.stock_requests.aggregate(pipeline_status).to_list(100)
    
    # Get top items requested
    all_requests = await db.stock_requests.find({}, {"_id": 0}).to_list(1000)
    item_counts = {}
    for req in all_requests:
        for item in req.get('items', []):
            item_name = item.get('item_name', 'Unknown')
            item_counts[item_name] = item_counts.get(item_name, 0) + item.get('quantity', 0)
    
    top_items = sorted(item_counts.items(), key=lambda x: x[1], reverse=True)[:5]
    
    return {
        "requests_by_status": requests_by_status,
        "top_items": [{"name": name, "quantity": qty} for name, qty in top_items]
    }

@api_router.get("/reports/financial")
async def get_financial_report(current_user: User = Depends(get_current_user)):
    transactions = await db.transactions.find({}, {"_id": 0}).sort("date", -1).to_list(1000)
    
    total_income = sum([t.get('total_amount', 0) for t in transactions if t.get('type') == 'sale'])
    total_expense = sum([t.get('total_amount', 0) for t in transactions if t.get('type') == 'stock_transfer'])
    
    return {
        "total_income": total_income,
        "total_expense": total_expense,
        "net_profit": total_income - total_expense,
        "transactions": transactions[:20]
    }

@api_router.get("/reports/performance")
async def get_performance_report(current_user: User = Depends(get_current_user)):
    # Get top performing counters by transaction volume
    counters = await db.counters.find({}, {"_id": 0}).to_list(1000)
    transactions = await db.transactions.find({}, {"_id": 0}).to_list(1000)
    
    counter_performance = []
    for counter in counters:
        counter_trans = [t for t in transactions if t.get('from_id') == counter['id'] or t.get('to_id') == counter['id']]
        total_amount = sum([t.get('total_amount', 0) for t in counter_trans])
        counter_performance.append({
            "counter_id": counter['id'],
            "counter_name": counter['name'],
            "total_transactions": len(counter_trans),
            "total_amount": total_amount
        })
    
    counter_performance.sort(key=lambda x: x['total_amount'], reverse=True)
    
    return {
        "top_counters": counter_performance[:10]
    }

# ==================== Notification Routes ====================

@api_router.get("/notifications", response_model=List[Notification])
async def get_notifications(current_user: User = Depends(get_current_user)):
    # Get notifications for current user or their UPC/Counter
    query = {"$or": [
        {"user_id": current_user.id}
    ]}
    if current_user.upc_id:
        query["$or"].append({"user_id": current_user.upc_id})
    if current_user.counter_id:
        query["$or"].append({"user_id": current_user.counter_id})
    
    notifications = await db.notifications.find(query, {"_id": 0}).sort("created_at", -1).limit(20).to_list(20)
    for notif in notifications:
        if isinstance(notif.get('created_at'), str):
            notif['created_at'] = datetime.fromisoformat(notif['created_at'])
    return notifications

@api_router.put("/notifications/{notification_id}/read", response_model=Notification)
async def mark_notification_read(notification_id: str, current_user: User = Depends(get_current_user)):
    await db.notifications.update_one({"id": notification_id}, {"$set": {"read": True}})
    notif = await db.notifications.find_one({"id": notification_id}, {"_id": 0})
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    if isinstance(notif.get('created_at'), str):
        notif['created_at'] = datetime.fromisoformat(notif['created_at'])
    return Notification(**notif)

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
