"""Read-only PostGIS GeoJSON geometry helpers preserving source geometries."""
from django.contrib.gis.db.models import GeometryField
from django.contrib.gis.db.models.functions import AsGeoJSON
from django.db.models import F, FloatField, Func, TextField, Value
from django.db.models.functions import Coalesce


class SimplifyPreserveTopology(Func):
    """PostGIS ST_SimplifyPreserveTopology(geom, tolerance) expression (read-only projection)."""

    function = 'ST_SimplifyPreserveTopology'
    arity = 2
    output_field = GeometryField(srid=4326)

    def __init__(self, expression, tolerance, **extra):
        extra.setdefault('output_field', GeometryField(srid=4326))
        super().__init__(expression, Value(float(tolerance), output_field=FloatField()), **extra)


DEFAULT_SIMPLIFY_TOLERANCE_DEG = 0.0004


def annotate_readonly_geojson(queryset, simplify=True, tolerance=DEFAULT_SIMPLIFY_TOLERANCE_DEG):
    """
    Annotate `geojson_str` directly in PostGIS using optional read-only topology-preserving
    simplification on MultiPolygons (`boundary`) and exact `Point` centroids (`centroid`).
    Never alters stored geometry columns.
    """
    boundary_expr = SimplifyPreserveTopology(F('boundary'), tolerance) if simplify else F('boundary')
    return queryset.annotate(
        geojson_str=Coalesce(
            AsGeoJSON(boundary_expr, output_field=TextField()),
            AsGeoJSON(F('boundary'), output_field=TextField()),
            AsGeoJSON(F('centroid'), output_field=TextField()),
            output_field=TextField(),
        )
    )
