from django.core.management.base import BaseCommand

from workshop.models import Product


STARTER_PRODUCTS = [
    {
        "slug": "soporte-katana-auriculares",
        "title": "Soporte Modular Katana & Auriculares",
        "description": "Soporte de escritorio de inspiración japonesa con base antideslizante y canal oculto para cables.",
        "category": "Gaming & Setup",
        "material": "PLA",
        "price": "24500",
        "production_cost": "7800",
        "weight_grams": 185,
        "print_minutes": 310,
        "lead_time": "24-48 hs",
        "availability": "En stock",
        "colors": ["Negro Carbón", "Naranja Forja", "Gris Titanio"],
        "badge": "Destacado",
        "published": True,
        "featured": True,
    },
    {
        "slug": "organizador-hexagonal-magnetico",
        "title": "Organizador Hexagonal Magnético",
        "description": "Celdas hexagonales encastrables con espacio para imanes de neodimio, ideales para ordenar el escritorio.",
        "category": "Accesorios",
        "material": "PETG",
        "price": "16800",
        "production_cost": "5200",
        "weight_grams": 120,
        "print_minutes": 205,
        "lead_time": "24-48 hs",
        "availability": "En stock",
        "colors": ["Negro Mate", "Grafito", "Naranja Forja"],
        "badge": "Top ventas",
        "published": True,
        "featured": True,
    },
    {
        "slug": "lampara-arquitectonica-kuro-light",
        "title": "Lámpara Arquitectónica Kuro-Light",
        "description": "Luminaria geométrica con difusor paramétrico de doble pared y luz cálida ambiental.",
        "category": "Decoración",
        "material": "PLA",
        "price": "38900",
        "production_cost": "13400",
        "weight_grams": 340,
        "print_minutes": 540,
        "lead_time": "3-4 días",
        "availability": "A pedido",
        "colors": ["Negro Obsidiana", "Blanco Marfil", "Terracota"],
        "badge": "Edición taller",
        "published": True,
        "featured": True,
    },
    {
        "slug": "dock-dual-joysticks",
        "title": "Dock Dual para Joysticks Pro",
        "description": "Base ergonómica para dos controles con estructura reforzada en PETG.",
        "category": "Gaming & Setup",
        "material": "PETG",
        "price": "19500",
        "production_cost": "6100",
        "weight_grams": 145,
        "print_minutes": 240,
        "lead_time": "48 hs",
        "availability": "En stock",
        "colors": ["Negro Carbón", "Azul Acero"],
        "badge": "Nuevo",
        "published": True,
        "featured": False,
    },
    {
        "slug": "busto-oni-cyber-forge",
        "title": "Busto Oni Cyber-Forge",
        "description": "Pieza coleccionable de alto detalle, terminada a mano y con acabado mate.",
        "category": "Figuras",
        "material": "PLA",
        "price": "44000",
        "production_cost": "15200",
        "weight_grams": 410,
        "print_minutes": 780,
        "lead_time": "4-5 días",
        "availability": "Edición limitada",
        "colors": ["Negro & Cobre", "Acero Cepillado"],
        "badge": "Edición limitada",
        "published": True,
        "featured": False,
    },
    {
        "slug": "kit-soportes-tecnicos",
        "title": "Kit Soportes Técnicos a Medida",
        "description": "Fabricación de engranajes, brackets, carcasas y repuestos funcionales a medida.",
        "category": "Repuestos",
        "material": "ABS",
        "price": "14500",
        "production_cost": "4300",
        "weight_grams": 95,
        "print_minutes": 165,
        "lead_time": "2-3 días",
        "availability": "A pedido",
        "colors": ["Negro Técnico", "Gris Industrial"],
        "badge": "A medida",
        "published": True,
        "featured": False,
    },
]


class Command(BaseCommand):
    help = "Create or update the initial Kurogane product catalog."

    def handle(self, *args, **options):
        for product_data in STARTER_PRODUCTS:
            slug = product_data["slug"]
            defaults = {
                key: value for key, value in product_data.items() if key != "slug"
            }
            Product.objects.update_or_create(slug=slug, defaults=defaults)
        self.stdout.write(self.style.SUCCESS("Starter catalog is ready."))
