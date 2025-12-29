const http = require('http');
const WebSocket = require('ws');

const PORT = 8080;

// Criar servidor HTTP
const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Stick Fighters - Multiplayer Server Running\n');
});

// Criar servidor WebSocket
const wss = new WebSocket.Server({ server });

// Armazenar salas de jogo
const rooms = new Map();

wss.on('connection', (ws) => {
    console.log('Novo cliente conectado');

    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);

            if (data.type === 'join-room') {
                handleJoinRoom(ws, data);
            } else if (data.type === 'game-state') {
                handleGameState(ws, data);
            } else if (data.type === 'action') {
                handleAction(ws, data);
            }
        } catch (error) {
            console.error('Erro ao processar mensagem:', error);
        }
    });

    ws.on('close', () => {
        handleDisconnect(ws);
        console.log('Cliente desconectado');
    });

    ws.on('error', (error) => {
        console.error('Erro WebSocket:', error);
    });
});

function handleJoinRoom(ws, data) {
    const { roomId, character, role } = data;

    if (!rooms.has(roomId)) {
        rooms.set(roomId, {
            players: new Map(),
            gameState: null
        });
    }

    const room = rooms.get(roomId);
    const playerData = {
        ws,
        character,
        role,
        id: Math.random().toString(36).substr(2, 9)
    };

    room.players.set(ws, playerData);
    ws.roomId = roomId;
    ws.playerId = playerData.id;

    // Enviar confirmação
    ws.send(JSON.stringify({
        type: 'joined-room',
        roomId,
        playerId: playerData.id,
        playersCount: room.players.size
    }));

    // Notificar outros jogadores
    broadcastToRoom(roomId, {
        type: 'player-joined',
        playerId: playerData.id,
        character,
        role
    }, ws);

    console.log(`Jogador ${playerData.id} entrou na sala ${roomId} como ${role}`);
}

function handleGameState(ws, data) {
    const { roomId, playerState } = data;

    if (!rooms.has(roomId)) return;

    const room = rooms.get(roomId);
    const playerData = room.players.get(ws);

    if (!playerData) return;

    // Broadcast do estado do jogador para outros na sala
    broadcastToRoom(roomId, {
        type: 'opponent-state',
        playerId: playerData.id,
        ...playerState
    }, ws);
}

function handleAction(ws, data) {
    const { roomId, action, payload } = data;

    if (!rooms.has(roomId)) return;

    const room = rooms.get(roomId);
    const playerData = room.players.get(ws);

    if (!playerData) return;

    // Broadcast da ação para outros na sala
    broadcastToRoom(roomId, {
        type: 'opponent-action',
        playerId: playerData.id,
        action,
        payload
    }, ws);
}

function handleDisconnect(ws) {
    if (!ws.roomId) return;

    const room = rooms.get(ws.roomId);
    if (!room) return;

    const playerData = room.players.get(ws);
    room.players.delete(ws);

    // Se sala ficou vazia, remover
    if (room.players.size === 0) {
        rooms.delete(ws.roomId);
        console.log(`Sala ${ws.roomId} foi removida`);
        return;
    }

    // Notificar outros jogadores que um jogador desconectou
    broadcastToRoom(ws.roomId, {
        type: 'player-disconnected',
        playerId: ws.playerId
    });
}

function broadcastToRoom(roomId, message, excludeWs = null) {
    const room = rooms.get(roomId);
    if (!room) return;

    const messageStr = JSON.stringify(message);

    room.players.forEach((playerData, playerWs) => {
        if (excludeWs && playerWs === excludeWs) return;
        if (playerWs.readyState === WebSocket.OPEN) {
            playerWs.send(messageStr);
        }
    });
}

// Iniciar servidor
server.listen(PORT, '0.0.0.0', () => {
    console.log(`🎮 Stick Fighters Server rodando em ws://0.0.0.0:${PORT}`);
    console.log(`Pronto para aceitar conexões de clientes!`);
});
