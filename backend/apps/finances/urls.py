from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    InvoiceViewSet, PaymentViewSet, CreditNoteViewSet, 
    ExpenseViewSet, FinanceStatsView, BankAccountViewSet, BankTransactionViewSet,
    TaxConfigurationViewSet, ETimsLogViewSet
)

router = DefaultRouter()
router.register(r'invoices', InvoiceViewSet)
router.register(r'payments', PaymentViewSet)
router.register(r'credit-notes', CreditNoteViewSet)
router.register(r'expenses', ExpenseViewSet)
router.register(r'bank-accounts', BankAccountViewSet)
router.register(r'bank-transactions', BankTransactionViewSet)
router.register(r'tax-config', TaxConfigurationViewSet)
router.register(r'etims-logs', ETimsLogViewSet)
router.register(r'stats', FinanceStatsView, basename='finance-stats')

urlpatterns = [
    path('', include(router.urls)),
]
