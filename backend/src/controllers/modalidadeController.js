import { listModalidades } from '../repositories/modalidadeRepository.js';

export async function getModalidades(req, res) {
  const modalidades = await listModalidades();
  res.status(200).json({ modalidades });
}
