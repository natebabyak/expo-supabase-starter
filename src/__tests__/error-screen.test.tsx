import { fireEvent, render, screen } from "@testing-library/react-native";

import { ErrorScreen } from "@/components/error-screen";

test("offers to try again", async () => {
  const retry = jest.fn(() => Promise.resolve());
  await render(<ErrorScreen error={new Error("Boom")} retry={retry} />);

  await fireEvent.press(screen.getByRole("button", { name: "Try again" }));

  expect(retry).toHaveBeenCalled();
});
