// -----------------------------------------------------------------------
// 2. DEMO SPECIMEN GENERATOR
// -----------------------------------------------------------------------
const DEMO_SPECIMENS = {
  kew2009: {
    label: "2009 Kew Gardens 50p",
    type: "coin",
    drawFn: (ctx, w, h) => {
      ctx.fillStyle = "#0B1120";
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, r = w * 0.36;
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const angle = (i * 2 * Math.PI) / 7 - Math.PI / 2;
        const x = cx + r * Math.cos(angle);
        const y = cy + r * Math.sin(angle);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      const grad = ctx.createRadialGradient(cx - 30, cy - 30, 15, cx, cy, r);
      grad.addColorStop(0, "#F1F5F9");
      grad.addColorStop(0.55, "#CBD5E1");
      grad.addColorStop(1, "#64748B");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#94A3B8";
      ctx.stroke();

      ctx.fillStyle = "#334155";
      for (let tier = 0; tier < 5; tier++) {
        const ty = cy - 55 + tier * 24;
        const tw = 34 + tier * 12;
        ctx.beginPath();
        ctx.moveTo(cx - tw, ty);
        ctx.quadraticCurveTo(cx, ty - 10, cx + tw, ty);
        ctx.lineTo(cx + tw - 8, ty + 12);
        ctx.lineTo(cx - tw + 8, ty + 12);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "#1E293B";
      ctx.font = "bold 20px Cinzel, serif";
      ctx.textAlign = "center";
      ctx.fillText("KEW GARDENS", cx, cy - 82);
      ctx.font = "bold 16px JetBrains Mono, monospace";
      ctx.fillText("1759 • 2009", cx, cy + 92);
      ctx.fillText("50 PENCE", cx, cy + 114);
      ctx.restore();
    }
  },
  newpence1983: {
    label: "1983 'New Pence' 2p Error",
    type: "coin",
    drawFn: (ctx, w, h) => {
      ctx.fillStyle = "#0B1120";
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, r = w * 0.36;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      const grad = ctx.createRadialGradient(cx - 25, cy - 25, 10, cx, cy, r);
      grad.addColorStop(0, "#F59E0B");
      grad.addColorStop(0.55, "#B45309");
      grad.addColorStop(1, "#78350F");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#D97706";
      ctx.stroke();

      ctx.fillStyle = "#FEF3C7";
      ctx.font = "bold 22px Cinzel, serif";
      ctx.textAlign = "center";
      ctx.fillText("NEW PENCE", cx, cy - 72);
      ctx.font = "bold 46px Cinzel, serif";
      ctx.fillText("2", cx, cy + 96);
      ctx.font = "bold 16px JetBrains Mono, monospace";
      ctx.fillStyle = "#FDE68A";
      ctx.fillText("1983 MULE ERROR", cx, cy + 12);
    }
  },
  aquatics2011: {
    label: "2011 Olympic Aquatics 50p (Lines Over Face)",
    type: "coin",
    drawFn: (ctx, w, h) => {
      ctx.fillStyle = "#0B1120";
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, r = w * 0.36;
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const angle = (i * 2 * Math.PI) / 7 - Math.PI / 2;
        const x = cx + r * Math.cos(angle);
        const y = cy + r * Math.sin(angle);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      const grad = ctx.createRadialGradient(cx - 20, cy - 20, 15, cx, cy, r);
      grad.addColorStop(0, "#E2E8F0");
      grad.addColorStop(1, "#64748B");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#94A3B8";
      ctx.stroke();

      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy - 10, 26, 0, Math.PI * 2);
      ctx.stroke();

      for (let l = -24; l <= 24; l += 10) {
        ctx.beginPath();
        ctx.moveTo(cx - 85, cy + l);
        ctx.bezierCurveTo(cx - 30, cy + l - 12, cx + 30, cy + l + 12, cx + 85, cy + l);
        ctx.stroke();
      }
      ctx.fillStyle = "#0F172A";
      ctx.font = "bold 16px JetBrains Mono, monospace";
      ctx.textAlign = "center";
      ctx.fillText("LONDON 2012", cx, cy - 75);
      ctx.fillText("50 PENCE • 2011", cx, cy + 88);
    }
  },
  newton2017: {
    label: "2017 Sir Isaac Newton 50p",
    type: "coin",
    drawFn: (ctx, w, h) => {
      ctx.fillStyle = "#0B1120";
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, r = w * 0.36;
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const angle = (i * 2 * Math.PI) / 7 - Math.PI / 2;
        const x = cx + r * Math.cos(angle);
        const y = cy + r * Math.sin(angle);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = "#CBD5E1";
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#94A3B8";
      ctx.stroke();

      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = 2.5;
      for (let a = 0; a < 3; a++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((a * Math.PI) / 3);
        ctx.beginPath();
        ctx.ellipse(0, 0, 82, 34, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = "#0F172A";
      ctx.font = "bold 15px Cinzel, serif";
      ctx.textAlign = "center";
      ctx.fillText("SIR ISAAC NEWTON", cx, cy - 76);
      ctx.font = "bold 15px JetBrains Mono, monospace";
      ctx.fillText("2017 • 50 PENCE", cx, cy + 92);
    }
  },
  austenAA01: {
    label: "Jane Austen £10 Polymer Note (AA01 Prefix)",
    type: "note",
    drawFn: (ctx, w, h) => {
      ctx.fillStyle = "#0B1120";
      ctx.fillRect(0, 0, w, h);
      const nx = w * 0.1, ny = h * 0.24, nw = w * 0.8, nh = h * 0.52;
      const grad = ctx.createLinearGradient(nx, ny, nx + nw, ny + nh);
      grad.addColorStop(0, "#EA580C");
      grad.addColorStop(0.5, "#F97316");
      grad.addColorStop(1, "#C2410C");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(nx, ny, nw, nh, 16);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#FED7AA";
      ctx.stroke();

      ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
      ctx.beginPath();
      ctx.roundRect(nx + 24, ny + 32, 68, nh - 64, 10);
      ctx.fill();

      ctx.fillStyle = "#FFF7ED";
      ctx.font = "bold 20px Cinzel, serif";
      ctx.textAlign = "left";
      ctx.fillText("BANK OF ENGLAND", nx + 110, ny + 44);
      ctx.font = "bold 36px Cinzel, serif";
      ctx.fillText("£10", nx + nw - 95, ny + 52);
      ctx.font = "italic 16px Georgia, serif";
      ctx.fillText("Jane Austen 1775–1817", nx + 110, ny + 84);

      ctx.fillStyle = "#0F172A";
      ctx.fillRect(nx + 108, ny + nh - 58, 195, 34);
      ctx.fillStyle = "#FBBF24";
      ctx.font = "bold 20px JetBrains Mono, monospace";
      ctx.fillText("AA01 000428", nx + 118, ny + nh - 34);
    }
  },
  charles5: {
    label: "King Charles III £5 Polymer Note",
    type: "note",
    drawFn: (ctx, w, h) => {
      ctx.fillStyle = "#0B1120";
      ctx.fillRect(0, 0, w, h);
      const nx = w * 0.1, ny = h * 0.24, nw = w * 0.8, nh = h * 0.52;
      const grad = ctx.createLinearGradient(nx, ny, nx + nw, ny + nh);
      grad.addColorStop(0, "#0284C7");
      grad.addColorStop(0.5, "#0D9488");
      grad.addColorStop(1, "#0369A1");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(nx, ny, nw, nh, 16);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#BAE6FD";
      ctx.stroke();

      ctx.fillStyle = "#F0F9FF";
      ctx.font = "bold 20px Cinzel, serif";
      ctx.textAlign = "left";
      ctx.fillText("BANK OF ENGLAND", nx + 26, ny + 44);
      ctx.font = "bold 38px Cinzel, serif";
      ctx.fillText("£5", nx + nw - 80, ny + 52);
      ctx.font = "600 15px Inter, sans-serif";
      ctx.fillText("King Charles III • First Issue", nx + 26, ny + 82);

      ctx.fillStyle = "#0F172A";
      ctx.fillRect(nx + 26, ny + nh - 58, 195, 34);
      ctx.fillStyle = "#38BDF8";
      ctx.font = "bold 20px JetBrains Mono, monospace";
      ctx.fillText("CA01 001948", nx + 36, ny + nh - 34);
    }
  }
};
