import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import path from 'node:path';
import { ProtoGrpcType } from '../proto/generated/user';
import { UserResponse__Output } from '../proto/generated/user/UserResponse';

const PROTO_PATH = path.join(__dirname, '../proto/user.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const userProto = grpc.loadPackageDefinition(packageDefinition) as unknown as ProtoGrpcType;

const client = new userProto.user.UserService('localhost:50051', grpc.credentials.createInsecure());

function createUser(name: string, email: string): Promise<UserResponse__Output> {
  return new Promise((resolve, reject) => {
    console.log('[CLIENT] Criando usuário com:', { name, email });

    client.CreateUser({ name, email }, (error: grpc.ServiceError | null, response: UserResponse__Output | undefined) => {
      if (error) {
        console.error('[CLIENT] Erro ao criar usuário:', error);
        return reject(error);
      }
      if (!response) {
        return reject(new Error('No response received'));
      }

      console.log('[CLIENT] Usuário criado:', response);
      resolve(response);
    });
  });
}

function getUser(id: string): Promise<UserResponse__Output> {
  return new Promise((resolve, reject) => {
    console.log('[CLIENT] Buscando usuário com ID:', id);

    client.GetUser({ id }, (error: grpc.ServiceError | null, response: UserResponse__Output | undefined) => {
      if (error) {
        console.error('[CLIENT] Erro ao buscar usuário:', error);
        return reject(error);
      }
      if (!response) {
        return reject(new Error('No response received'));
      }

      console.log('[CLIENT] Usuário encontrado:', response);
      resolve(response);
    });
  });
}

function listUsers(): Promise<void> {
  return new Promise((resolve, reject) => {
    console.log('[CLIENT] Listando usuários');

    const call = client.ListUsers({});

    call.on('data', (user: UserResponse__Output) => {
      console.log('[CLIENT] Usuário recebido:', user);
    });

    call.on('end', () => {
      console.log('[CLIENT] Listagem de usuários finalizada');
      resolve();
    });

    call.on('error', (error: grpc.ServiceError) => {
      console.error('[CLIENT] Erro ao listar usuários:', error);
      reject(error);
    });
  });
}

async function main() {
  try {
    const user1 = await createUser('Alice', 'alice@example.com');
    await createUser('Bob', 'bob@example.com');

    await getUser(user1.id);

    await listUsers();

    try {
      await getUser('1000');
    } catch {
      console.log(
        '[CLIENT] Tratamento de erro ao buscar usuário inexistente funcionou corretamente',
      );
    }
  } catch (error) {
    console.error('[CLIENT] Erro na execução do cliente:', error);
  }
}

main();
