from rest_framework import serializers
from .models import User, Role, ClinicSetting

class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = '__all__'

class ClinicSettingSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClinicSetting
        fields = '__all__'

class UserSerializer(serializers.ModelSerializer):
    role_data = RoleSerializer(source='user_role', read_only=True)
    
    class Meta:
        model = User
        fields = (
            'id', 'username', 'email', 'first_name', 'last_name', 'role', 
            'user_role', 'role_data', 'phone_number', 'avatar', 
            'license_number', 'last_login', 'is_active'
        )

class UserCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = (
            'id', 'username', 'email', 'password', 'first_name', 'last_name', 
            'role', 'user_role', 'phone_number', 'license_number', 'is_active'
        )
        extra_kwargs = {'password': {'write_only': True}}

    def create(self, validated_data):
        user = User.objects.create_user(**validated_data)
        return user
