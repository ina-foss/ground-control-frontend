import type { RoleResponse } from './role'

export interface UserInfoResponse {
  email: string
  firstname: string | null
  lastname: string | null
  is_active: boolean
}

export interface UserWithRolesResponse {
  email: string
  firstname: string | null
  lastname: string | null
  is_active: boolean
  created_at: string | null
  updated_at: string | null
  last_login_at: string | null
  roles: RoleResponse[]
}

export interface CreateUserRequest {
  email: string
  firstname: string | null
  lastname: string | null
  role_ids: number[]
}

export interface BulkCreateUsersRequest {
  emails: string[]
  role_ids: number[]
}

export interface PaginatedUsersResponse {
  items: UserWithRolesResponse[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface AssignRolesRequest {
  role_ids: number[]
}

export interface AssignRolesByNameRequest {
  role_names: string[]
}

export interface GetUsersParams {
  page?: number
  page_size?: number
  sort_by?: string
  sort_order?: 'asc' | 'desc'
  search?: string
}
