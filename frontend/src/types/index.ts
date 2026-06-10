export interface User {
  id: number
  name: string
  email: string
  role: 'admin' | 'staff'
  is_active: boolean
  created_at: string
}

export interface Fabric {
  id: number
  name: string
  category: string
  image_path: string
  uploaded_by: number
  created_at: string
}

export interface CustomerSession {
  id: number
  customer_name: string
  customer_mobile: string
  created_at: string
}

export interface Generation {
  id: number
  fabric_id: number
  customer_session_id: number
  garment_type: string
  input_customer_image: string
  generated_image: string | null
  status: 'pending' | 'processing' | 'completed' | 'failed'
  created_by: number
  created_at: string
  fabric?: Fabric
  customer_session?: CustomerSession
  created_by_user?: User
}

export type GarmentType = 'shirt' | 'suit' | 'kurta'
