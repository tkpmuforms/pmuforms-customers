import { createRef } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import Turnstile from "./Turnstile";

let options;
const fake = { render: jest.fn(), reset: jest.fn(), remove: jest.fn() };

beforeEach(() => {
  options = undefined;
  // CRA resets mock implementations before each test
  fake.render.mockImplementation((el, opts) => {
    options = opts;
    return "widget-1";
  });
  window.turnstile = fake;
});

afterEach(() => {
  delete window.turnstile;
});

const setup = (props = {}) => {
  const onVerify = jest.fn();
  const ref = createRef();
  const utils = render(
    <Turnstile ref={ref} siteKey="site-key" action="contact" onVerify={onVerify} {...props} />
  );
  return { ...utils, onVerify, ref };
};

describe("Turnstile", () => {
  it("renders the widget with the site key and action", async () => {
    setup();
    await waitFor(() => expect(fake.render).toHaveBeenCalled());
    expect(options).toMatchObject({ sitekey: "site-key", action: "contact", "refresh-expired": "auto" });
  });

  it("passes the token on, and withdraws it when it expires", async () => {
    const { onVerify } = setup();
    await waitFor(() => expect(fake.render).toHaveBeenCalled());

    act(() => options.callback("tok"));
    expect(onVerify).toHaveBeenLastCalledWith("tok");

    act(() => options["expired-callback"]());
    expect(onVerify).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole("status")).toHaveTextContent("expired");
  });

  it("shows an error with a way to try again", async () => {
    const { onVerify } = setup();
    await waitFor(() => expect(fake.render).toHaveBeenCalled());

    act(() => options["error-callback"]("300030"));
    expect(onVerify).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole("alert")).toHaveTextContent("couldn't load");

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(fake.reset).toHaveBeenCalledWith("widget-1");
  });

  it("can be reset after a submission", async () => {
    const { ref, onVerify } = setup();
    await waitFor(() => expect(fake.render).toHaveBeenCalled());
    act(() => ref.current.reset());
    expect(fake.reset).toHaveBeenCalledWith("widget-1");
    expect(onVerify).toHaveBeenLastCalledWith(null);
  });

  it("removes the widget when the page closes", async () => {
    const { unmount } = setup();
    await waitFor(() => expect(fake.render).toHaveBeenCalled());
    unmount();
    expect(fake.remove).toHaveBeenCalledWith("widget-1");
  });

  it("says so, instead of rendering, when no site key is configured", () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    setup({ siteKey: "" });
    expect(screen.getByRole("alert")).toHaveTextContent("can't be sent right now");
    expect(fake.render).not.toHaveBeenCalled();
    console.error.mockRestore();
  });

  it("loads Cloudflare's script when it isn't on the page yet", async () => {
    delete window.turnstile;
    const append = jest.spyOn(document.head, "appendChild");
    setup();
    const script = append.mock.calls[0][0];
    expect(script.src).toContain("challenges.cloudflare.com/turnstile");
    expect(script.src).toContain("render=explicit");

    window.turnstile = fake;
    act(() => script.onload());
    await waitFor(() => expect(fake.render).toHaveBeenCalled());
    append.mockRestore();
  });
});
