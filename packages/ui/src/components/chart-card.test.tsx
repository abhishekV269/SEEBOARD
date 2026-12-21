// Purpose: Unit and axe-core accessibility tests for KpiCard and ChartCard components.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../test-a11y.js";
import { ChartCard } from "./chart-card.js";
import { KpiCard } from "./kpi-card.js";

afterEach(() => {
  cleanup();
});

describe("ChartCard & KpiCard", () => {
  it("toggles between chart and semantic table fallback with aria-pressed", () => {
    render(
      <ChartCard
        title="Volume Trend"
        summary="Daily tickets"
        annotationLabel="Outage spike"
        chart={<div>Visual chart</div>}
        tableFallback={
          <table>
            <caption>Daily tickets</caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Count</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>2026-11-06</td>
                <td>47</td>
              </tr>
            </tbody>
          </table>
        }
      />,
    );

    expect(screen.getByText("Visual chart")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    const toggle = screen.getByRole("button", { name: "View as table" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "View as chart" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("has zero axe-core accessibility violations across KpiCard and ChartCard", async () => {
    const { container } = render(
      <div>
        <KpiCard
          label="Tickets Received"
          value="1,482"
          delta={{ label: "+14% vs prior", direction: "up", sentiment: "neutral" }}
        />
        <ChartCard
          title="Volume Trend"
          summary="Daily tickets"
          defaultShowTable
          chart={<div>Visual chart</div>}
          tableFallback={
            <table>
              <caption>Daily tickets</caption>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Count</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>2026-11-06</td>
                  <td>47</td>
                </tr>
              </tbody>
            </table>
          }
        />
      </div>,
    );

    await expectNoA11yViolations(container);
  });
});
