export const CONNECTED_GMAIL = 'pratikshacsit083@academiacollege.edu.np'

// The admin emails. Make sure these same emails are allowed in your Firestore rules.
export const ADMIN_EMAILS = [
  CONNECTED_GMAIL,
  'pratikshavushal69@gmail.com',
  'pratikshavushal0@gmail.com',
]

export const CATEGORIES = [
  'Academic',
  'Examination',
  'Events',
  'Holidays',
  'Admissions',
  'General',
]

export const CATEGORY_STYLES = {
  Academic: {
    bar: 'bg-[#243b70]',
    badge: 'bg-[#eef2f7] text-[#243b70] border-[#d6dfea]',
    dot: 'bg-[#243b70]',
  },
  Examination: {
    bar: 'bg-[#243b70]',
    badge: 'bg-[#eef2f7] text-[#243b70] border-[#d6dfea]',
    dot: 'bg-[#243b70]',
  },
  Events: {
    bar: 'bg-[#243b70]',
    badge: 'bg-[#eef2f7] text-[#243b70] border-[#d6dfea]',
    dot: 'bg-[#243b70]',
  },
  Holidays: {
    bar: 'bg-[#243b70]',
    badge: 'bg-[#eef2f7] text-[#243b70] border-[#d6dfea]',
    dot: 'bg-[#243b70]',
  },
  Admissions: {
    bar: 'bg-[#243b70]',
    badge: 'bg-[#eef2f7] text-[#243b70] border-[#d6dfea]',
    dot: 'bg-[#243b70]',
  },
  General: {
    bar: 'bg-[#243b70]',
    badge: 'bg-[#eef2f7] text-[#243b70] border-[#d6dfea]',
    dot: 'bg-[#243b70]',
  },
}

export function formatDate(value, withTime = false) {
  if (value && value.toDate) {
    const date = value.toDate()
    if (withTime) {
      return date.toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    }
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }
  return '—'
}

export function authMessage(err) {
  const code = (err && err.code) || ''
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Wrong email or password. Please try again.'
    case 'auth/invalid-email':
      return 'Please enter a valid email address.'
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please log in instead.'
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.'
    case 'auth/too-many-requests':
      return 'Too many attempts or SMS requests. Please wait before trying again.'
    case 'auth/invalid-verification-code':
      return 'That verification code is incorrect. Check the latest SMS and try again.'
    case 'auth/code-expired':
    case 'auth/session-expired':
      return 'That verification code has expired. Request a new code and try again.'
    case 'auth/quota-exceeded':
      return 'The SMS limit for this project has been reached. Wait and contact the portal administrator if it continues.'
    case 'auth/captcha-check-failed':
      return 'The security check could not be completed. Refresh the page and try again.'
    case 'auth/invalid-phone-number':
      return 'Enter a valid phone number in international format, including the country code.'
    case 'auth/network-request-failed':
      return 'Network problem. Check your internet connection and try again.'
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing.'
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Please allow popups and try again.'
    case 'auth/unauthorized-domain':
      return 'This website address is not allowed in Firebase yet (Authentication -> Settings -> Authorized domains).'
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase Authentication settings yet.'
    default:
      return 'Something went wrong (' + (code || 'unknown error') + ').'
  }
}

export function formatBytes(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function estimatePhotosBytes(photos = []) {
  return photos.reduce((sum, item) => sum + (item?.url?.length || 0), 0)
}

export function getPhotoImageClass(photo) {
  const framing = photo?.framing || 'portrait'
  if (framing === 'full') {
    return 'h-full w-full object-contain bg-slate-100'
  }
  if (framing === 'center') {
    return 'h-full w-full object-cover object-center'
  }
  // Default 'portrait': keep upper-third / faces fully visible instead of center-cropping heads
  return 'h-full w-full object-cover object-[50%_15%]'
}

/**
 * Resize and compress an uploaded image file so it fits reliably inside Firestore
 * without requiring separate Storage bucket rules.
 */
export function compressImageFile(file, { maxDimension = 1200, quality = 0.8 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please choose an image file (JPG, PNG, or WebP).'))
      return
    }

    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the selected image.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('The selected file is not a valid image.'))
      img.onload = () => {
        let { width, height } = img
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width)
            width = maxDimension
          } else {
            width = Math.round((width * maxDimension) / height)
            height = maxDimension
          }
        }

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Image processing is unavailable in this browser.'))
          return
        }

        ctx.drawImage(img, 0, 0, width, height)

        let dataUrl = canvas.toDataURL('image/jpeg', quality)
        if (dataUrl.length > 260000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.65)
        }

        const cleanName = file.name.replace(/\.[^.]+$/, '')
        resolve({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          url: dataUrl,
          caption: '',
          name: file.name,
          title: cleanName,
          addedAt: new Date().toISOString(),
          isExternal: false,
        })
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export function buildGmailComposeUrl({ subject, body, to = CONNECTED_GMAIL }) {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to,
    su: subject || 'Academia Digital Notice Board',
    body: body || '',
  })
  return `https://mail.google.com/mail/?${params.toString()}`
}

/**
 * Automatically notify the connected Gmail inbox when a notice or photo is published.
 * Never blocks Firestore saves if offline or awaiting first-time activation.
 */
export async function notifyConnectedGmail({
  action,
  noticeTitle,
  category,
  summary,
  photosCount = 0,
  actorEmail,
}) {
  try {
    const response = await fetch(`https://formsubmit.co/ajax/${CONNECTED_GMAIL}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        _subject: `[Academia Notice Board] ${action}: ${noticeTitle}`,
        _template: 'table',
        _captcha: 'false',
        Action: action,
        Notice: noticeTitle,
        Category: category || 'General',
        Summary: summary || '—',
        'Attached Photos': String(photosCount),
        'Published By': actorEmail || CONNECTED_GMAIL,
        'Connected Gmail': CONNECTED_GMAIL,
        Timestamp: new Date().toLocaleString('en-GB'),
      }),
    })

    if (!response.ok) {
      return { sent: false, reason: 'Gmail sync endpoint returned an error.' }
    }
    const data = await response.json().catch(() => ({}))
    return { sent: data?.success !== 'false', message: data?.message || '' }
  } catch {
    return { sent: false, reason: 'Network unavailable for automatic Gmail sync.' }
  }
}
