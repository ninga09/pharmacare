from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import AppointmentViewSet, WaitingRoomEntryViewSet

router = DefaultRouter()
router.register(r'waiting-room', WaitingRoomEntryViewSet, basename='waiting-room')
router.register(r'', AppointmentViewSet, basename='appointments')

urlpatterns = [
    path('', include(router.urls)),
]
