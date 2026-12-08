"""Standardized DRF pagination utility preserving Jalnetra metadata envelopes."""
import math
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response


class JalnetraPagination(PageNumberPagination):
    page_size = 50
    page_size_query_param = 'page_size'
    max_page_size = 200

    def get_paginated_envelope(self, items, extra_metadata=None):
        """Return consistent pagination metadata alongside custom endpoint fields."""
        count = self.page.paginator.count
        page_size = self.get_page_size(self.request) or self.page_size
        total_pages = max(1, math.ceil(count / page_size)) if page_size else 1
        payload = {
            'count': count,
            'next': self.get_next_link(),
            'previous': self.get_previous_link(),
            'page': self.page.number,
            'page_size': page_size,
            'total_pages': total_pages,
            'results': items,
        }
        if extra_metadata:
            payload.update(extra_metadata)
        return Response(payload)
