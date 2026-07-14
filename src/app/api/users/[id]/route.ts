import { NextResponse } from 'next/server';
import { dbService } from '@/lib/db';

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = await params;
    const { id } = resolvedParams;

    if (!id) {
      return NextResponse.json({ error: 'Missing user ID' }, { status: 400 });
    }

    // Unbind card first
    const users = await dbService.getUsers();
    const user = users.find(u => u.id === id);

    if (user) {
      const cards = await dbService.getCards();
      const card = cards.find(c => c.uid.toLowerCase() === user.rfidUid.toLowerCase());
      if (card) {
        card.assignedUserId = null;
        card.status = 'inactive';
        // Mark revocation in history
        if (card.assignmentHistory.length > 0 && !card.assignmentHistory[0].revokedAt) {
          card.assignmentHistory[0].revokedAt = new Date().toISOString();
        }
        await dbService.saveCard(card);
      }
    }

    await dbService.deleteUser(id);

    return NextResponse.json({ success: true, message: 'User deleted successfully' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
