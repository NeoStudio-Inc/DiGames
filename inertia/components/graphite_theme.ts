import { theme as themeTokens, type ThemeConfig } from 'antd'
import type { CSSProperties } from 'react'

export function graphiteColors(dark: boolean) {
  return dark
    ? {
        canvas: '#191a1c',
        surface: '#222325',
        input: '#1b1c1e',
        border: '#3b3d41',
        text: '#f0f0f1',
        muted: '#aeb0b5',
        selection: '#303236',
        accent: '#d3d4d7',
        control: '#676a71',
        outline: '#5b5e64',
        solid: '#f5f5f6',
        solidText: '#202124',
        solidHover: '#e0e1e3',
        solidActive: '#ccced1',
        secondary: '#37393e',
        secondaryHover: '#45474d',
        secondaryActive: '#2e3034',
      }
    : {
        canvas: '#f4f4f5',
        surface: '#ffffff',
        input: '#ffffff',
        border: '#dedfe2',
        text: '#26272a',
        muted: '#61636a',
        selection: '#ededf0',
        accent: '#45474d',
        control: '#575a62',
        outline: '#c4c6cb',
        solid: '#303136',
        solidText: '#ffffff',
        solidHover: '#47494f',
        solidActive: '#202124',
        secondary: '#e6e7e9',
        secondaryHover: '#dadbde',
        secondaryActive: '#ced0d4',
      }
}

type GraphiteColors = ReturnType<typeof graphiteColors>

export function graphiteTheme(dark: boolean, colors = graphiteColors(dark)): ThemeConfig {
  const surfaceTokens = {
    colorBgLayout: colors.canvas,
    colorBgContainer: colors.surface,
    colorBgElevated: colors.surface,
    colorBorder: colors.border,
    colorBorderSecondary: colors.border,
    colorText: colors.text,
    colorTextSecondary: colors.muted,
    colorTextTertiary: colors.muted,
    colorTextPlaceholder: colors.muted,
    colorLink: colors.accent,
    colorLinkHover: colors.text,
    colorLinkActive: colors.text,
  }
  return {
    algorithm: dark ? themeTokens.darkAlgorithm : themeTokens.defaultAlgorithm,
    token: {
      ...surfaceTokens,
      colorPrimary: colors.control,
      colorInfo: colors.control,
      colorPrimaryBorder: colors.outline,
      controlOutline: dark ? '#ffffff24' : '#24252a20',
      borderRadius: 8,
      fontFamily: 'Inter, system-ui, sans-serif',
    },
    components: {
      ...(!dark && {
        Alert: {
          colorInfoBg: colors.selection,
          colorInfoBorder: colors.border,
        },
      }),
      Button: {
        colorPrimary: colors.solid,
        colorPrimaryHover: colors.solidHover,
        colorPrimaryActive: colors.solidActive,
        primaryColor: colors.solidText,
        defaultColor: colors.text,
        defaultBg: colors.secondary,
        defaultBorderColor: colors.secondary,
        defaultHoverBg: colors.secondaryHover,
        defaultHoverBorderColor: colors.secondaryHover,
        defaultHoverColor: colors.text,
        defaultActiveBg: colors.secondaryActive,
        defaultActiveBorderColor: colors.secondaryActive,
        defaultActiveColor: colors.text,
      },
      Input: { colorBgContainer: colors.input },
      Select: { colorBgContainer: colors.input },
      Menu: {
        darkItemSelectedBg: colors.selection,
        darkItemSelectedColor: colors.accent,
        darkItemHoverBg: colors.canvas,
      },
      Table: { headerBg: colors.canvas, cellPaddingBlock: 12, cellPaddingInline: 14 },
    },
  }
}

export function graphiteStyle(colors: GraphiteColors): CSSProperties {
  return {
    '--dc-canvas': colors.canvas,
    '--dc-panel': colors.surface,
    '--dc-muted': colors.muted,
    '--dc-text': colors.text,
    '--dc-border': colors.border,
    '--dc-soft': colors.selection,
    '--dc-accent': colors.accent,
    '--dc-control': colors.control,
    '--dc-outline': colors.outline,
    '--dc-solid': colors.solid,
    '--dc-solid-text': colors.solidText,
  } as CSSProperties
}
