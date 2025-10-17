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
    const collection = db.collection('questionHistory');

    if (req.method === 'GET') {
      const history = await collection.find().toArray();
      res.status(200).json(history);
    } else if (req.method === 'POST') {
      const history = req.body;
      const operations = Object.entries(history).map(([questionId, data]) => ({
        updateOne: {
          filter: { _id: questionId },
          update: { $set: { questionId, ...data } },
          upsert: true
        }
      }));
      
      await collection.bulkWrite(operations);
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