import { beforeEach, describe, it, expect, vi } from "vitest";
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import type { VueWrapper } from "@vue/test-utils";
import AnnotationModeBadge from "~/components/atoms/annotationModeBadge/AtomAnnotationModeBadge.vue";

const { useRouteMock } = vi.hoisted(() => ({
  useRouteMock: vi.fn(),
}));

mockNuxtImport("useRoute", () => useRouteMock);

const scenarios = [
  {
    desc: "mode=read, email present",
    query: { mode: "read", email: "test@email.com" },
    modeExists: true,
    userExists: true,
    emailText: "test@email.com",
  },
  {
    desc: "mode=read, no email",
    query: { mode: "read", email: null },
    modeExists: true,
    userExists: false,
  },
  {
    desc: "mode != read", // covers edit, unknown, undefined...
    query: { mode: "edit", email: "test@email.com" },
    modeExists: false,
    userExists: false,
  },
];

describe("AnnotationModeBadge", () => {
  let wrapper: VueWrapper;

  it.each(scenarios)("$desc", async ({ query, modeExists, userExists, emailText }) => {
    useRouteMock.mockReturnValue({ query });
    wrapper = await mountSuspended(AnnotationModeBadge);

    const modeBadge = wrapper.find("mode-wrapper");
    const userBadge = wrapper.find("user-wrapper");

    expect(modeBadge.exists()).toBe(modeExists);
    expect(userBadge.exists()).toBe(userExists);

    if (emailText) {
      expect(userBadge.text()).toContain(emailText);
    }
    if (modeExists) {
      expect(modeBadge.text()).toContain("Mode lecture");
    }
  });
});
