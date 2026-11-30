import { redirect } from "next/navigation";

export default function FlightsIndexPage() {
  redirect("/flights/search");
}
