from django.urls import path, include
from rest_framework.routers import DefaultRouter

from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)
from .views import (
    UserViewSet, ClinicSettingViewSet, RoleViewSet, 
    PasswordResetViewSet, BackupViewSet
)
from .dashboard import DashboardSummaryView
from .statistics import StatisticsView

router = DefaultRouter()
router.register(r'users', UserViewSet)
router.register(r'clinic-settings', ClinicSettingViewSet)
router.register(r'roles', RoleViewSet)
router.register(r'auth-reset', PasswordResetViewSet, basename='auth-reset')
router.register(r'backup', BackupViewSet, basename='backup')

urlpatterns = [
    path('', include(router.urls)),
    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('summary/', DashboardSummaryView.as_view(), name='dashboard-summary'),
    path('statistics/', StatisticsView.as_view(), name='statistics'),
]
