from fastapi import APIRouter, Depends, status
from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.dependencies import get_current_admin, get_session
from app.models import Admin
from app.schemas import AdminLoginSchema, OrderStatusUpdateSchema
from app.security import ADMIN_ACCESS_TOKEN_EXPIRE_MINUTES
from app.services import admin_service, order_service

admin_router = APIRouter(prefix="/admin", tags=["admin"])


@admin_router.post(
    "/login",
    summary="Admin login",
    description="Validate administrator email and password in the database and issue an admin JWT token.",
    status_code=status.HTTP_200_OK,
)
def login_admin(data: AdminLoginSchema, session: Session = Depends(get_session)):
    admin, token = admin_service.authenticate_admin(data.email, data.password, session)

    return JSONResponse(
        status_code=status.HTTP_200_OK,
        content={
            "authorized": True,
            "can_enter": True,
            "email": admin.email,
            "access_token": token,
            "token_type": "bearer",
            "expires_in": ADMIN_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            "message": "Administrador autenticado com sucesso.",
        },
    )


@admin_router.get(
    "/verify",
    summary="Verify admin access eligibility",
    description="Check whether the authenticated administrator is eligible to enter the system.",
    status_code=status.HTTP_200_OK,
)
def verify_admin(current_admin: Admin = Depends(get_current_admin)):
    return JSONResponse(
        status_code=status.HTTP_200_OK,
        content=admin_service.get_admin_eligibility_payload(current_admin),
    )


@admin_router.get(
    "/orders",
    summary="List all orders for admin",
    description="Return all orders with client, address, and item details for the authenticated administrator.",
    status_code=status.HTTP_200_OK,
)
def list_admin_orders(
    _: Admin = Depends(get_current_admin),
    session: Session = Depends(get_session),
):
    orders = order_service.get_all_orders_admin(session)
    return JSONResponse(
        status_code=status.HTTP_200_OK,
        content=jsonable_encoder([
            {
                "id": order.id,
                "order_id": order.id,
                "date": order.date,
                "status": order.status,
                "subtotal": order.subtotal,
                "client": {
                    "id": order.client.id,
                    "name": order.client.name,
                    "email": order.client.email,
                    "telephone": order.client.telephone,
                } if order.client else None,
                "address": {
                    "cep": order.address.cep,
                    "road": order.address.road,
                    "number": order.address.number,
                    "complement": order.address.complement,
                    "neighborhood": order.address.neighborhood,
                    "city": order.address.city,
                    "state": order.address.state,
                } if order.address else None,
                "items": [
                    {
                        "box_id": item.box_id,
                        "box_name": item.box.name if item.box else f"Caixa #{item.box_id}",
                        "quantity": item.quantity,
                        "size": item.size,
                        "unit_price": item.unit_price,
                    }
                    for item in order.items
                ],
            }
            for order in orders
        ]),
    )


@admin_router.patch(
    "/orders/{order_id}/status",
    summary="Update order status",
    description="Update the status of an order as an authenticated administrator.",
    status_code=status.HTTP_200_OK,
)
def update_admin_order_status(
    order_id: int,
    data: OrderStatusUpdateSchema,
    _: Admin = Depends(get_current_admin),
    session: Session = Depends(get_session),
):
    order = order_service.update_order_status(order_id, data.status, session)
    return JSONResponse(
        status_code=status.HTTP_200_OK,
        content=jsonable_encoder({
            "id": order.id,
            "order_id": order.id,
            "status": order.status,
            "message": "Status do pedido atualizado com sucesso.",
        }),
    )
