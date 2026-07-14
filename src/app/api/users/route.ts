import { NextResponse } from 'next/server';
import { dbService, User } from '@/lib/db';

export async function GET() {
  try {
    const users = await dbService.getUsers();
    return NextResponse.json(users);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { id, name, rfidUid, email, phone, department, designation, gender, expiryDate, status, role, accessLevel } = body;

    if (!id || !name || !rfidUid) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const users = await dbService.getUsers();
    const existing = users.find(u => u.id === id);

    const user: User = {
      id,
      name,
      rfidUid,
      email: email || '',
      phone: phone || '',
      department: department || 'General',
      designation: designation || 'Staff',
      gender: gender || 'Other',
      joiningDate: existing ? existing.joiningDate : new Date().toISOString().split('T')[0],
      expiryDate: expiryDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: status || 'active',
      role: role || 'Viewer',
      accessLevel: accessLevel || 1,
      photoUrl: body.photoUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      createdBy: existing ? existing.createdBy : 'Admin Dashboard',
      lastUpdated: new Date().toISOString(),
    };

    await dbService.saveUser(user);

    // Sync card assignment in the cards list
    const cards = await dbService.getCards();
    const cardIdx = cards.findIndex(c => c.uid.toLowerCase() === rfidUid.toLowerCase());
    if (cardIdx >= 0) {
      const card = cards[cardIdx];
      card.status = 'active';
      card.assignedUserId = user.id;
      // Add to assignment history if not already there
      const alreadyAssigned = card.assignmentHistory.some((h: any) => h.userId === user.id && !h.revokedAt);
      if (!alreadyAssigned) {
        card.assignmentHistory.unshift({
          userId: user.id,
          userName: user.name,
          assignedAt: new Date().toISOString(),
        });
      }
      await dbService.saveCard(card);
    } else {
      // Auto-create the card if it doesn't exist
      const newCard = {
        uid: rfidUid.trim().toUpperCase(),
        status: 'active' as const,
        expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        assignedUserId: user.id,
        assignmentHistory: [{
          userId: user.id,
          userName: user.name,
          assignedAt: new Date().toISOString(),
        }]
      };
      await dbService.saveCard(newCard);
    }

    return NextResponse.json({ success: true, user });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
