import { NextResponse } from 'next/server';
import { dbService, RFIDCard } from '@/lib/db';

export async function GET() {
  try {
    const cards = await dbService.getCards();
    return NextResponse.json(cards);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { uid, status, expiryDate, assignedUserId } = body;

    if (!uid) {
      return NextResponse.json({ error: 'Missing Card UID' }, { status: 400 });
    }

    const cards = await dbService.getCards();
    const existing = cards.find(c => c.uid.toLowerCase() === uid.toLowerCase());

    const card: RFIDCard = {
      uid,
      status: status || 'inactive',
      expiryDate: expiryDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      assignedUserId: assignedUserId || null,
      assignmentHistory: existing ? existing.assignmentHistory : [],
    };

    // If binding a user
    if (assignedUserId && (!existing || existing.assignedUserId !== assignedUserId)) {
      const users = await dbService.getUsers();
      const user = users.find(u => u.id === assignedUserId);
      if (user) {
        // Unbind user from any old card first
        const oldCard = cards.find(c => c.assignedUserId === assignedUserId && c.uid !== uid);
        if (oldCard) {
          oldCard.assignedUserId = null;
          oldCard.status = 'inactive';
          if (oldCard.assignmentHistory.length > 0 && !oldCard.assignmentHistory[0].revokedAt) {
            oldCard.assignmentHistory[0].revokedAt = new Date().toISOString();
          }
          await dbService.saveCard(oldCard);
        }

        // Record history on new card
        card.assignmentHistory.unshift({
          userId: user.id,
          userName: user.name,
          assignedAt: new Date().toISOString(),
        });
        
        // Update user rfid binding
        user.rfidUid = uid;
        await dbService.saveUser(user);
      }
    } else if (!assignedUserId && existing && existing.assignedUserId) {
      // Unbinding
      const users = await dbService.getUsers();
      const user = users.find(u => u.id === existing.assignedUserId);
      if (user) {
        user.rfidUid = '';
        await dbService.saveUser(user);
      }
      if (card.assignmentHistory.length > 0 && !card.assignmentHistory[0].revokedAt) {
        card.assignmentHistory[0].revokedAt = new Date().toISOString();
      }
    }

    await dbService.saveCard(card);

    return NextResponse.json({ success: true, card });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const uid = searchParams.get('uid');

    if (!uid) {
      return NextResponse.json({ error: 'Missing uid parameter' }, { status: 400 });
    }

    // Unbind from user first
    const cards = await dbService.getCards();
    const card = cards.find(c => c.uid.toLowerCase() === uid.toLowerCase());
    
    if (card && card.assignedUserId) {
      const users = await dbService.getUsers();
      const user = users.find(u => u.id === card.assignedUserId);
      if (user) {
        user.rfidUid = '';
        await dbService.saveUser(user);
      }
    }

    await dbService.deleteCard(uid);

    return NextResponse.json({ success: true, message: 'Card deleted successfully' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
