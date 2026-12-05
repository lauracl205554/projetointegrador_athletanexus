import { loginUser, registerUser } from '../services/authService.js';
import { getCurrentUser } from '../services/userService.js';

export async function register(req, res) {
  const result = await registerUser(req.body);
  res.status(201).json({
    message: 'Conta criada com sucesso.',
    ...result
  });
}

export async function login(req, res) {
  const result = await loginUser(req.body);
  res.status(200).json({
    message: 'Login realizado com sucesso.',
    ...result
  });
}

export async function me(req, res) {
  const user = await getCurrentUser(req.auth.sub);
  res.status(200).json({ user });
}

