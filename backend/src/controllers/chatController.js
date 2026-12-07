import {
  getConversationMessages,
  listMyConversations,
  openConversation,
  sendConversationMessage,
} from '../services/chatService.js';

export async function getConversations(req, res) {
  const result = await listMyConversations(req.auth.sub);
  res.status(200).json(result);
}

export async function postOpenConversation(req, res) {
  const result = await openConversation({
    userId: req.auth.sub,
    matchId: req.body?.matchId,
    otherUserId: req.body?.otherUserId,
  });
  res.status(200).json(result);
}

export async function getMessages(req, res) {
  const result = await getConversationMessages({
    userId: req.auth.sub,
    conversationId: req.params.id,
    beforeId: req.query?.beforeId,
    limit: req.query?.limit,
  });
  res.status(200).json(result);
}

export async function postMessage(req, res) {
  const result = await sendConversationMessage({
    userId: req.auth.sub,
    conversationId: req.params.id,
    conteudo: req.body?.conteudo,
  });
  res.status(201).json(result);
}
