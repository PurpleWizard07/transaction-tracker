import { NextResponse } from 'next/server';
import { sql } from '@vercel/postgres';
import bcrypt from 'bcryptjs';

// Get all users (admin only)
export async function GET(request) {
    try {
        const token = request.cookies.get('auth-token');
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userData = JSON.parse(token.value);
        if (!userData.isAdmin) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const result = await sql`
      SELECT id, username, is_admin, created_at 
      FROM users 
      ORDER BY created_at DESC
    `;

        return NextResponse.json({ users: result.rows });
    } catch (error) {
        console.error('Get users error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch users' },
            { status: 500 }
        );
    }
}

// Create new user (admin only)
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

        const { username, password, isAdmin } = await request.json();

        if (!username || !password) {
            return NextResponse.json(
                { error: 'Username and password required' },
                { status: 400 }
            );
        }

        // Check if username exists
        const existing = await sql`
      SELECT id FROM users WHERE username = ${username}
    `;

        if (existing.rows.length > 0) {
            return NextResponse.json(
                { error: 'Username already exists' },
                { status: 400 }
            );
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert user
        const result = await sql`
      INSERT INTO users (username, password, is_admin)
      VALUES (${username}, ${hashedPassword}, ${isAdmin || false})
      RETURNING id, username, is_admin, created_at
    `;

        return NextResponse.json({
            success: true,
            user: result.rows[0],
        });
    } catch (error) {
        console.error('Create user error:', error);
        return NextResponse.json(
            { error: 'Failed to create user' },
            { status: 500 }
        );
    }
}

// Delete user (admin only)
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
        const userId = searchParams.get('id');

        if (!userId) {
            return NextResponse.json(
                { error: 'User ID required' },
                { status: 400 }
            );
        }

        // Prevent admin from deleting themselves
        if (parseInt(userId) === userData.userId) {
            return NextResponse.json(
                { error: 'Cannot delete your own account' },
                { status: 400 }
            );
        }

        await sql`DELETE FROM users WHERE id = ${userId}`;

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Delete user error:', error);
        return NextResponse.json(
            { error: 'Failed to delete user' },
            { status: 500 }
        );
    }
}