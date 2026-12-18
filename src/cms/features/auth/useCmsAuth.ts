import { useContext } from 'react'
import { CmsAuthContext } from './cmsAuthContext'

export default function useCmsAuth() {
  const context = useContext(CmsAuthContext)
  if (!context) throw new Error('useCmsAuth harus digunakan di dalam CmsAuthProvider.')
  return context
}
