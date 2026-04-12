import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async

class WaitingRoomConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_group_name = 'waiting_room'

        # Join room group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )

        await self.accept()

    async def disconnect(self, close_code):
        # Leave room group
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

    # Receive message from WebSocket
    async def receive(self, text_data):
        data = json.loads(text_data)
        message = data.get('message')

        # Send message to room group
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'waiting_room_message',
                'message': message
            }
        )

    # Receive message from room group
    async def waiting_room_message(self, event):
        message = event['message']

        # Send message to WebSocket
        await self.send(text_data=json.dumps({
            'message': message
        }))

    # Custom updates (e.g. status changed)
    async def status_update(self, event):
        await self.send(text_data=json.dumps({
            'type': 'STATUS_UPDATE',
            'data': event['data']
        }))
