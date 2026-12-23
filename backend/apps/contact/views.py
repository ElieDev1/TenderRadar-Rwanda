from rest_framework import generics, serializers
from rest_framework.permissions import AllowAny

from apps.common.throttling import ContactThrottle

from .models import ContactMessage


class ContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ["name", "email", "message"]


class ContactView(generics.CreateAPIView):
    permission_classes = [AllowAny]
    throttle_classes = [ContactThrottle]
    serializer_class = ContactSerializer
