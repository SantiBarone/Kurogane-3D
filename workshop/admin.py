from django.contrib import admin

from .models import Cost, Product, Quote, Sale


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "price", "published", "featured")
    list_filter = ("published", "featured", "category")
    search_fields = ("title", "description")
    prepopulated_fields = {"slug": ("title",)}


admin.site.register(Quote)
admin.site.register(Sale)
admin.site.register(Cost)
