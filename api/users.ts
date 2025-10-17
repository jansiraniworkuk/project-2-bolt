import { VercelRequest, VercelResponse } from '@vercel/node';
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri!);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!uri) {
    return res.status(500).json({ error: 'MongoDB URI not configured' });
  }

  try {
    await client.connect();
    const db = client.db('mathspractice');
    const collection = db.collection('users');

    if (req.method === 'POST') {
      const user = req.body;
      await collection.updateOne(
        { _id: user.id },
        { $set: user },
        { upsert: true }
      );
      res.status(200).json({ success: true });
    } else {
      res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    await client.close();
  }
}