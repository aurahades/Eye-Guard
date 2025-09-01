import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const domains = await db.monitoredDomain.findMany({
      where: {
        active: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json(domains)
  } catch (error) {
    console.error('Domains fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { domain } = body

    if (!domain || typeof domain !== 'string') {
      return NextResponse.json(
        { error: 'Domain is required' },
        { status: 400 }
      )
    }

    // Check if domain already exists
    const existing = await db.monitoredDomain.findFirst({
      where: {
        domain: domain.trim().toLowerCase()
      }
    })

    if (existing) {
      // Reactivate if it exists but is inactive
      if (!existing.active) {
        const updated = await db.monitoredDomain.update({
          where: { id: existing.id },
          data: { active: true }
        })
        return NextResponse.json(updated)
      }
      return NextResponse.json(
        { error: 'Domain already exists' },
        { status: 400 }
      )
    }

    const newDomain = await db.monitoredDomain.create({
      data: {
        domain: domain.trim().toLowerCase()
      }
    })

    return NextResponse.json(newDomain)
  } catch (error) {
    console.error('Domain creation error:', error)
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
        { error: 'Domain ID is required' },
        { status: 400 }
      )
    }

    await db.monitoredDomain.delete({
      where: {
        id
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Domain deletion error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}