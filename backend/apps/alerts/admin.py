from django.contrib import admin
from .models import Alert


@admin.register(Alert)
class AlertAdmin(admin.ModelAdmin):
    list_display = ('title', 'module', 'location', 'severity', 'status', 'is_mock', 'created_at')
    list_filter = ('module', 'severity', 'status', 'is_mock')
