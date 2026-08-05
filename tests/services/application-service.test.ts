import { describe, it, expect, beforeEach, vi } from 'vitest';
import ApplicationService from '~/services/application-service';
import { storeToRefs } from 'pinia';
import { useAuth } from '@/stores/auth';

// Mock `useAuth` and `storeToRefs`
vi.mock('@/stores/auth', () => ({
  useAuth: vi.fn(),
}));

vi.mock('pinia', () => ({
  storeToRefs: vi.fn(),
}));

describe('ApplicationService', () => {
  let applicationService: ApplicationService;
  const hasRoleMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    // Le store d'auth expose désormais hasRole() et userRoles.
    (useAuth as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      hasRole: hasRoleMock,
    });
    applicationService = new ApplicationService();
  });

  describe('getUserRoles', () => {
    it('should return the role names from the store', () => {
      (storeToRefs as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
        userRoles: { value: ['admin', 'editor', 'viewer'] },
      });

      const roles = applicationService.getUserRoles();

      expect(roles).toEqual(['admin', 'editor', 'viewer']);
    });

    it('should return an empty array when the user has no roles', () => {
      (storeToRefs as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
        userRoles: { value: [] },
      });

      const roles = applicationService.getUserRoles();

      expect(roles).toEqual([]);
    });
  });

  describe('hasRole', () => {
    it('should delegate to the auth store hasRole', () => {
      hasRoleMock.mockReturnValue(true);

      expect(applicationService.hasRole('admin')).toBe(true);
      expect(hasRoleMock).toHaveBeenCalledWith('admin');
    });

    it('should return false when the store does not grant the role', () => {
      hasRoleMock.mockReturnValue(false);

      expect(applicationService.hasRole('unknown')).toBe(false);
    });
  });
});
