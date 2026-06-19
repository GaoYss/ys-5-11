from fastapi import APIRouter, Query

from app.schemas.loyalty import AdjustPointsRequest, EarnPointsRequest, OperationResult, PointRule, Transaction
from app.services.loyalty_service import LoyaltyService

router = APIRouter()
service = LoyaltyService()


@router.get("/rules", response_model=list[PointRule])
def list_rules() -> list[dict]:
    return service.list_point_rules()


@router.post("/earn", response_model=OperationResult)
def earn_points(payload: EarnPointsRequest) -> dict:
    return service.earn_points(payload.member_id, payload.amount, payload.rule_id)


@router.post("/adjust", response_model=OperationResult)
def adjust_points(payload: AdjustPointsRequest) -> dict:
    return service.adjust_points(payload.member_id, payload.points, payload.note)


@router.get("/transactions", response_model=list[Transaction])
def list_transactions(
    member_id: int | None = Query(default=None),
    type: list[str] | None = Query(default=None),
) -> list[dict]:
    return service.list_transactions(member_id=member_id, tx_type=type)
