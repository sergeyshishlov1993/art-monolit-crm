import { defineStore } from "pinia";
import { ref } from "vue";
import type { PublicUser } from "@/types/api";

export const useUserStore = defineStore("user", () => {
  const user = ref<PublicUser | null>(JSON.parse(localStorage.getItem("user") || "null"));

  function setUser(newUser: PublicUser) {
    user.value = newUser;
    localStorage.setItem("user", JSON.stringify(newUser));
  }

  return { user, setUser };
});
