from fastapi import APIRouter, HTTPException
from map_data import REGIONS, REGIONS_BY_ID

router = APIRouter(prefix="/api/world", tags=["world"])


@router.get("/regions")
def list_regions():
    return [r.model_dump() for r in REGIONS]


@router.get("/region/{region_id}")
def get_region(region_id: str):
    region = REGIONS_BY_ID.get(region_id)
    if not region:
        raise HTTPException(status_code=404, detail=f"Region '{region_id}' not found")
    return region.model_dump()
