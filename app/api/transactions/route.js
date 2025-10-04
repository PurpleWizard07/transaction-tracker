import { NextResponse } from 'next/server';
import { sql } from '@vercel/postgres';

// Get transactions
export async function GET(request) {
    try {
        const token = request.cookies.get('auth-token');
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userData = JSON.parse(token.value);
        const { searchParams } = new URL(request.url);
        const userId = searchParams.get('userId');

        let result;

        if (userData.isAdmin) {
            // Admin can see all transactions or filter by user
            if (userId) {
                result = await sql`
          SELECT t.*, u.username 
          FROM transactions t
          JOIN users u ON t.user_id = u.id
          WHERE t.user_id = ${userId}
          ORDER BY t.date DESC, t.time DESC
        `;
            } else {
                result = await sql`
          SELECT t.*, u.username 
          FROM transactions t
          JOIN users u ON t.user_id = u.id
          ORDER BY t.date DESC, t.time DESC
        `;
            }
        } else {
            // Regular users see only their transactions
            result = await sql`
        SELECT t.*, u.username 
        FROM transactions t
        JOIN users u ON t.user_id = u.id
        WHERE t.user_id = ${userData.userId}
        ORDER BY t.date DESC, t.time DESC
      `;
        }

        return NextResponse.json({ transactions: result.rows });
    } catch (error) {
        console.error('Get transactions error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch transactions' },
            { status: 500 }
        );
    }
}

// Create transaction (admin only)
export async function POST(request) {
    try {
        const token = request.cookies.get('auth-token');
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userData = JSON.parse(token.value);
        if (!userData.isAdmin) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const { userId, date, time, place, amount, status } = await request.json();

        if (!userId || !date || !time || !place || !amount) {
            return NextResponse.json(
                { error: 'All fields are required' },
                { status: 400 }
            );
        }

        const result = await sql`
      INSERT INTO transactions (user_id, date, time, place, amount, status)
      VALUES (${userId}, ${date}, ${time}, ${place}, ${amount}, ${status || 'pending'})
      RETURNING *
    `;

        return NextResponse.json({
            success: true,
            transaction: result.rows[0],
        });
    } catch (error) {
        console.error('Create transaction error:', error);
        return NextResponse.json(
            { error: 'Failed to create transaction' },
            { status: 500 }
        );
    }
}

// Update transaction (admin only)
export async function PUT(request) {
    try {
        const token = request.cookies.get('auth-token');
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userData = JSON.parse(token.value);
        if (!userData.isAdmin) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const { id, userId, date, time, place, amount, status } = await request.json();

        if (!id) {
            return NextResponse.json(
                { error: 'Transaction ID required' },
                { status: 400 }
            );
        }

        const result = await sql`
      UPDATE transactions
      SET user_id = ${userId}, date = ${date}, time = ${time}, 
          place = ${place}, amount = ${amount}, status = ${status},
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ${id}
      RETURNING *
    `;

        return NextResponse.json({
            success: true,
            transaction: result.rows[0],
        });
    } catch (error) {
        console.error('Update transaction error:', error);
        return NextResponse.json(
            { error: 'Failed to update transaction' },
            { status: 500 }
        );
    }
}

// Delete transaction (admin only)
export async function DELETE(request) {
    try {
        const token = request.cookies.get('auth-token');
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userData = JSON.parse(token.value);
        if (!userData.isAdmin) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const { searchParams } = new URL(request.url);
        const transactionId = searchParams.get('id');

        if (!transactionId) {
            return NextResponse.json(
                { error: 'Transaction ID required' },
                { status: 400 }
            );
        }

        await sql`DELETE FROM transactions WHERE id = ${transactionId}`;

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Delete transaction error:', error);
        return NextResponse.json(
            { error: 'Failed to delete transaction' },
            { status: 500 }
        );
    }
}