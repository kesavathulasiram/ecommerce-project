import { createTheme } from "@mui/material/styles";

/* Dark navy + metallic gold theme for the Material UI pieces (buttons, inputs, dialogs, menus).
   Custom CSS in styles/ and components/ refines the look; this keeps MUI in the same palette. */

const GOLD_GRADIENT = "linear-gradient(135deg, #fff3c2 0%, #ffd44d 35%, #f7b500 70%, #ffe38a 100%)";
const GOLD_GRADIENT_HOVER = "linear-gradient(135deg, #fff8d8 0%, #ffdc70 35%, #ffbe1f 70%, #fff0a0 100%)";

export const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: "#ffc83a", light: "#fff3c2", dark: "#c98700", contrastText: "#1d1400" },
    secondary: { main: "#38a1ff", light: "#9bd4ff", dark: "#2563eb", contrastText: "#03112e" },
    success: { main: "#3ee39a" },
    error: { main: "#ff5f7e" },
    warning: { main: "#ffb84a" },
    info: { main: "#64b5ff" },
    background: { default: "#040c24", paper: "#0b1f4f" },
    text: { primary: "#f2f6ff", secondary: "#bfcbe8", disabled: "#5f7198" },
    divider: "rgba(84, 150, 255, 0.2)"
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    button: { textTransform: "none", fontWeight: 800, letterSpacing: 0.2 }
  },
  components: {
    MuiAppBar: {
      styleOverrides: { root: { backgroundImage: "none" } }
    },
    MuiPaper: {
      styleOverrides: { root: { backgroundImage: "none" } }
    },
    MuiDrawer: {
      styleOverrides: { paper: { backgroundImage: "none" } }
    },
    MuiAlert: {
      styleOverrides: { root: { borderRadius: 14, backgroundImage: "none" } }
    },
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 14, minHeight: 44 },
        containedPrimary: {
          background: GOLD_GRADIENT,
          color: "#1d1400",
          boxShadow: "0 10px 26px rgba(255, 190, 40, 0.3)",
          "&:hover": {
            background: GOLD_GRADIENT_HOVER,
            boxShadow: "0 12px 32px rgba(255, 190, 40, 0.45)"
          },
          "&.Mui-disabled": {
            background: "rgba(255, 255, 255, 0.08)",
            color: "rgba(255, 255, 255, 0.35)",
            boxShadow: "none"
          }
        },
        outlinedPrimary: {
          borderColor: "rgba(255, 205, 70, 0.55)",
          color: "#ffd95a",
          "&:hover": {
            borderColor: "#ffd95a",
            background: "rgba(255, 205, 70, 0.08)"
          }
        },
        textPrimary: {
          color: "#ffd95a"
        }
      }
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          background: "rgba(3, 12, 36, 0.8)",
          borderRadius: 14,
          transition: "box-shadow 0.25s ease",
          "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(84, 150, 255, 0.28)" },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(84, 150, 255, 0.5)" },
          "&.Mui-focused": { boxShadow: "0 0 0 4px rgba(56, 161, 255, 0.18)" },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "#38a1ff", borderWidth: 1 }
        },
        input: { color: "#f2f6ff" }
      }
    },
    MuiInputLabel: {
      styleOverrides: {
        root: {
          color: "#bfcbe8",
          "&.Mui-focused": { color: "#9bd4ff" }
        }
      }
    },
    MuiPopover: {
      styleOverrides: {
        paper: {
          background: "#0b1f4f",
          border: "1px solid rgba(84, 150, 255, 0.3)",
          backgroundImage: "none"
        }
      }
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundColor: "#0c1f4f",
          backgroundImage: "linear-gradient(165deg, #0f2a63, #06142f)",
          border: "1px solid rgba(84, 150, 255, 0.35)",
          borderRadius: 22
        }
      }
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          background: "#06122d",
          border: "1px solid rgba(255, 205, 70, 0.4)",
          color: "#f2f6ff",
          fontSize: 12,
          borderRadius: 10
        }
      }
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: { background: "rgba(84, 150, 255, 0.15)", borderRadius: 999 },
        bar: { background: "linear-gradient(90deg, #38a1ff, #ffd44d)", borderRadius: 999 }
      }
    }
  }
});

export default theme;
