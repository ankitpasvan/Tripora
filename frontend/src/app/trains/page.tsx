import { redirect } from "next/navigation";

export default function TrainsIndexPage() {
  redirect("/trains/search");
}
