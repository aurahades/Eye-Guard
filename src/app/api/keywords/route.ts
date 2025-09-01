import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const keywords = await db.monitoringKeyword.findMany({
      where: {
        active: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json(keywords.map(k => ({
      id: k.id,
      text: k.keyword
    })))
  } catch (error) {
    console.error('Keywords fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { keyword } = body

    if (!keyword || typeof keyword !== 'string') {
      return NextResponse.json(
        { error: 'Keyword is required' },
        { status: 400 }
      )
    }

    // Check if keyword already exists
    const existing = await db.monitoringKeyword.findFirst({
      where: {
        keyword: keyword.trim().toLowerCase()
      }
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Keyword already exists' },
        { status: 400 }
      )
    }

    const newKeyword = await db.monitoringKeyword.create({
      data: {
        keyword: keyword.trim().toLowerCase()
      }
    })

    return NextResponse.json({
      id: newKeyword.id,
      text: newKeyword.keyword
    })
  } catch (error) {
    console.error('Keyword creation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'Keyword ID is required' },
        { status: 400 }
      )
    }

    await db.monitoringKeyword.delete({
      where: {
        id
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Keyword deletion error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}