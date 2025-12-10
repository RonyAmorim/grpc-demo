import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { ReflectionService } from '@grpc/reflection';

interface User {
  id: string;
  name: string;
  email: string;
  create_at: string;
}

const users = new Map<string, User>();

const PROTO_PATH = path.join(__dirname, '../proto/user.proto');

// definições de como o gRPC deve carregar o arquivo .proto
const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const userProto = grpc.loadPackageDefinition(packageDefinition).user as any;

function createUser(call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) {
  console.log('[SERVER] CreateUser Chamado com:', call.request);

  const { name, email } = call.request;

  if (!name || !email) {
    return callback({
      code: grpc.status.INVALID_ARGUMENT,
      message: 'Nome e email são obrigatórios',
    });
  }

  const user: User = {
    id: randomUUID(),
    name,
    email,
    create_at: new Date().toISOString(),
  };

  users.set(user.id, user);

  console.log('[SERVER] Usuário criado:', user);

  callback(null, user);
}

function getUser(call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) {
  console.log('[SERVER] GetUser Chamado com:', call.request);

  const user = users.get(call.request.id);

  if (!user) {
    return callback({
      code: grpc.status.NOT_FOUND,
      message: 'Usuário não encontrado',
    });
  }

  console.log('[SERVER] Usuário encontrado:', user);

  callback(null, user);
}

function listUsers(call: grpc.ServerWritableStream<any, any>) {
  console.log('[SERVER] ListUsers Chamado');
  console.log('[SERVER] Total de usuários:', users.size);

  for (const user of users.values()) {
    console.log('[SERVER] Enviando usuário:', user);
    call.write(user);
  }

  call.end();
}

function main() {
  const server = new grpc.Server();

  server.addService(userProto.UserService.service, {
    CreateUser: createUser,
    GetUser: getUser,
    ListUsers: listUsers,
  });

  const reflectionService = new ReflectionService(packageDefinition);
  reflectionService.addToServer(server);

  const address = '0.0.0.0:50051';
  server.bindAsync(address, grpc.ServerCredentials.createInsecure(), (error, port) => {
    if (error) {
      console.error('[SERVER] Erro ao iniciar o servidor:', error);
      return;
    }
    console.log(`[SERVER] Servidor gRPC rodando em ${address}`);
  });
}

main();
