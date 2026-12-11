export interface RoleResponse {
  id: number
  name: string
  description: string | null
  created_at: string | null
  updated_at: string | null
}

export interface CreateRoleRequest {
  name: string
  description: string | null
}

export interface UpdateRoleRequest {
  name?: string | null
  description?: string | null
}
