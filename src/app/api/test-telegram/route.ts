import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function POST(request: NextRequest) {
  try {
    // Check authorization
    const authHeader = request.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { telegramToken, telegramChatId } = body as {
      telegramToken?: string
      telegramChatId?: string
    }

    if (!telegramToken || !telegramChatId) {
      return NextResponse.json(
        { error: 'Telegram token and chat ID are required' },
        { status: 400 }
      )
    }

    // Normalize chat id: allow numeric ID or @username
    const rawInput = String(telegramChatId).trim()
    const normalizedChatId = /^-?\d+$/.test(rawInput)
      ? rawInput
      : rawInput.startsWith('@')
        ? rawInput
        : `@${rawInput}`

    // Build message
    const testMessage = (
      `<b>Security Monitor - Test Message</b>\n\n` +
      `Your Telegram bot is successfully configured!\n\n` +
      `<b>Test Details:</b>\n` +
      `• Bot Token: ${telegramToken.substring(0, 10)}...\n` +
      `• Chat ID: ${normalizedChatId}\n` +
      `• Time: ${new Date().toLocaleString()}`
    )

    // Helper to send a message
    async function sendMessage(chatId: string | number) {
      const telegramUrl = `https://api.telegram.org/bot${telegramToken}/sendMessage`
      const res = await fetch(telegramUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text: testMessage, parse_mode: 'HTML' })
      })
      return res
    }

    // Try sending to provided chat id first
    let telegramResponse = await sendMessage(normalizedChatId)

    // If chat not found, attempt to resolve numeric chat id via getUpdates
    if (!telegramResponse.ok) {
      let errorData: any = null
      try { errorData = await telegramResponse.json() } catch {}
      console.error('Telegram API error:', errorData || telegramResponse.statusText)

      const description = errorData?.description || ''
      const isChatNotFound = errorData?.error_code === 400 && /chat not found/i.test(description)
      const isForbidden = errorData?.error_code === 403

      if (isForbidden) {
        return NextResponse.json(
          { error: 'Bot is blocked or not allowed in this chat. Start a chat with your bot or add it to the group/channel, then try again.' },
          { status: 400, headers: { 'Cache-Control': 'no-store' } }
        )
      }

      if (isChatNotFound) {
        // Try to find chat id from recent updates (user must have sent a message to the bot)
        try {
          const updatesUrl = `https://api.telegram.org/bot${telegramToken}/getUpdates`
          const updatesRes = await fetch(updatesUrl)
          const updates = await updatesRes.json()

          const target = rawInput.replace(/^@/, '').toLowerCase()
          let foundChatId: number | null = null

          if (Array.isArray(updates?.result)) {
            for (const u of updates.result) {
              const chats = [u.message?.chat, u.channel_post?.chat, u.my_chat_member?.chat, u.chat_member?.chat].filter(Boolean)
              for (const chat of chats) {
                const username = (chat.username || '').toLowerCase()
                if (username && username === target) {
                  foundChatId = chat.id
                  break
                }
              }
              if (foundChatId) break
            }
          }

          if (foundChatId) {
            // Retry with discovered numeric chat id
            telegramResponse = await sendMessage(foundChatId)
            if (telegramResponse.ok) {
              const result = await telegramResponse.json()
              return NextResponse.json({
                success: true,
                message: 'Test message sent successfully',
                messageId: result.result?.message_id,
                resolvedChatId: foundChatId
              })
            }
          }
        } catch (resolveErr) {
          console.error('Failed to resolve chat ID via getUpdates:', resolveErr)
        }

        return NextResponse.json(
          { error: 'Chat not found. If this is a user, first start a chat with your bot so it can see your chat ID, then use the numeric ID. For channels/groups, ensure the bot is a member and use @username or numeric ID.' },
          { status: 400, headers: { 'Cache-Control': 'no-store' } }
        )
      }

      // Generic error
      return NextResponse.json(
        { error: errorData?.description ? `Telegram API error: ${errorData.description}` : 'Failed to send test message' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    const result = await telegramResponse.json()
    console.log('Telegram test message sent successfully:', result)

    return NextResponse.json({
      success: true,
      message: 'Test message sent successfully',
      messageId: result.result?.message_id,
    }, { headers: { 'Cache-Control': 'no-store' } })

  } catch (err) {
    const error = err as Error
    console.error('Telegram test error:', error)
    return NextResponse.json(
      { error: 'Failed to send test message to Telegram' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    )
  }
}
