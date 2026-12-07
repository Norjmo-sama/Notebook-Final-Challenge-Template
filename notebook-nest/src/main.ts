import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { firebaseAuth } from './firebase.js';                    // at the top, with the other imports

const { users } = await firebaseAuth.listUsers(1);               // just above: await bootstrap();
console.log('Firebase Admin OK. First user:', users[0]?.email);

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
