import Lara from '@primeuix/themes/lara'
import {definePreset} from '@primeuix/themes'

export const INA_DESIGN_SYSTEM_PRIME_PRESET = {
  semantic: {
    primary: {
      50: 'rgb(var(--primary-50))',
      100: 'rgb(var(--primary-100))',
      200: 'rgb(var(--primary-200))',
      300: 'rgb(var(--primary-300))',
      400: 'rgb(var(--primary-400))',
      500: 'var(--primary-color)',
      600: 'rgb(var(--primary-600))',
      700: 'rgb(var(--primary-700))',
      800: 'rgb(var(--primary-800))',
      900: 'rgb(var(--primary-900))',
      950: 'rgb(var(--primary-950))',
    }
  },
  components: {
    button: {
      root: {
        borderRadius: 'var(--radius-sm)',
        paddingY: 'var(--space-xs)',
        paddingX: 'var(--space-sm)',
        iconOnlyWidth: '24px',
      }, 
      colorScheme: {
        light: {
          root: {
            primary: {
              background: 'var(--link)',
              hoverBackground: 'var(--hover)',
              activeBackground: 'var(--active)',
              borderColor: 'var(--link)',
              hoverBorderColor: 'var(--hover)',
              activeBorderColor: 'var(--active)',
              color: 'var(--neutral-color)',
            },
            contrast: {
              hoverBackground: 'var(--hover-contrast)',
            },
            outlilned: {
              primary: {
                activeBackground: 'var(--active-contrast)',
                borderColor: 'var(--link)',
                color: 'var(--link)',
              }
            },
            text: {
              primary: {
                hoverBackground: 'var(--extra-1-hover-contrast)',
              },  
              danger: {
                hoverBackground: 'var(--extra-4-hover-contrast)',
              },
            }
          }
        },
        dark: {
          root: {
            primary: {
              background: "var(--link)",
              hoverBackground: "var(--hover)",
              activeBackground: "var(--active)",
              borderColor: "var(--link)",
              hoverBorderColor: "var(--hover)",
              activeBorderColor: "var(--active)",
              color: "var(--neutral-color)"
            },
            contrast: {
              hoverBackground: "var(--hover-contrast)"
            },
            outlined: {
              primary: {
                activeBackground: "var(--active-contrast)",
                borderColor: "var(--link)",
                color: "var(--link)",
                hoverBackground: "var(--hover-contrast)"
              }
            },
            link: {
              color: "var(--link)",
              hoverColor: "var(--hover)"
            },
             text: {
              primary: {
                color: "var(--link)",
                hoverColor: "var(--hover)",
                hoverBackground: "var(--hover-contrast)"
              }
            }
          }
        }
      }
    },
    checkbox: {
      borderRadius: 'var(--radius-sm)',
      height: '1.125rem',
      width: '1.125rem',
      colorScheme: {
        light: {
          background: 'var(--p-surface-0)',
          checkedBackground: 'var(--link)',
          checkedHoverBackground: 'var(--hover)',
          hoverBorderColor: 'var(--hover)',
          checkedBorderColor: 'var(--link)',
          checkedHoverBorderColor: 'var(--hover)',
        },
        dark: {
          background: 'var(--grey-950)',
          checkedBackground: 'var(--link)',
          checkedHoverBackground: 'var(--hover)',
          hoverBorderColor: 'var(--hover)',
          checkedBorderColor: 'var(--link)',
          checkedHoverBorderColor: 'var(--hover)',
        }
      }
    },
    chip: {
      borderRadius: 'var(--radius-xl)',
      paddingX: 'var(--space-sm)',
      paddingY: 'var(--space-xs)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)'
        },
        dark: {
          background: 'var(--grey-900)'
        }
      }
    },
    datepicker: {
      colorScheme: {
        light: {
          inputIconColor: 'var(--link)',
          panelBackground: 'var(--surface-color)',
          dateSelectedBackground: 'var(--link)',
          dateSelectedColor: 'var(--surface-color)',
          dateHoverBackground: 'var(--grey-700)',
          dateHoverColor: 'var(--link)',

        },
        dark: {
          dropdownBackground: 'var(--surface-color)',
          inputIconColor: 'var(--link)',
          panelBackground: 'var(--grey-950)',
          dateSelectedBackground: 'var(--link)',
          dateSelectedColor: 'var(--surface-color)',
          dateHoverBackground: 'var(--grey-600)',
          dateHoverColor: 'var(--link)',
        }
      }
    },
    drawer: {
      background: 'var(--grey-900)',
      titleFontSize: 'var(--space-lg)'
    },
    inputtext: {
      paddingY: 'var(--space-xs)',
      paddingX: 'var(--space-sm)',
      smFontSize: 'var(--font-size-sm)',
      lgFontSize: 'var(--font-size-xl)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          borderColor: 'var(--link)',
          hoverBorderColor: 'var(--hover)',
          focusBorderColor: 'var(--active)',
          focusRingShadow: 'var(--focus-ring-shadow)',
        },
        dark: {
          background: 'var(--surface-color)',
          borderColor: 'var(--link)',
          hoverBorderColor: 'var(--hover)',
          focusBorderColor: 'var(--active)',
          focusRingShadow: 'var(--focus-ring-shadow)',
        }
      }
    },
    menu: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--p-surface-0)',
        },
        dark: {
          background: 'var(--grey-900)',
          borderColor: 'var(--grey-600)',
        }
      }
    },
    multiselect: {
      paddingY: 'var(--space-xs)',
      paddingX: 'var(--space-sm)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          borderColor: 'var(--link)',
          hoverBorderColor: 'var(--hover)',
          focusBorderColor: 'var(--active)',
          focusRingShadow: 'var(--focus-ring-shadow)',
        },
        dark: {
          background: 'var(--surface-color)',
          borderColor: 'var(--link)',
          hoverBorderColor: 'var(--hover)',
          focusBorderColor: 'var(--active)',
          focusRingShadow: 'var(--focus-ring-shadow)',
          dropdownColor: 'var(--link)',
          overlayBackground: 'var(--grey-950)',
          optionFocusBackground: 'var(--grey-600)',
          optionFocusColor: 'var(--link)',
          optionSelectedBackground: 'var(--link)',
          optionSelectedColor: 'var(--grey-900)',
          optionSelectedFocusBackground: 'var(--link)',
          optionSelectedFocusColor: 'var(--grey-900)',
          iconColor: 'var(--link)',
        }
      }
    },
    select: {
      borderRadius: 'var(--radius-sm)',
      paddingX: 'var(--space-sm)',
      paddingY: 'var(--space-xs)',
      listHeaderPaddingY: 'var(--space-sm)',
      //dropdownWidth: '3rem',
      optionPadding: 'var(--space-xs)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
        },
        dark: {
          background: 'var(--surface-color)',
          borderColor: 'var(--link)',
          hoverBorderColor: 'var(--hover)',
          focusBorderColor: 'var(--active)',
          focusRingShadow: 'var(--focus-ring-shadow)',
          dropdownColor: 'var(--link)',
          overlayBackground: 'var(--grey-950)',
          optionFocusBackground: 'var(--grey-600)',
          optionFocusColor: 'var(--link)',
          optionSelectedBackground: 'var(--link)',
          optionSelectedColor: 'var(--grey-900)',
          optionSelectedFocusBackground: 'var(--link)',
          optionSelectedFocusColor: 'var(--grey-900)',
          iconColor: 'var(--link)',

        }
      }
    },
    tabs: {
      tabBorderWidth: 'var(--tabs-tab-border-width)',
      tabPadding: '1rem',
      colorScheme: {
        light: {
          tablistBackground: 'var(--surface-color)',
          tabBackground: 'var(--surface-color)',
          tabHoverBackground: 'var(--surface-color)',
          tabActiveBackground: 'var(--surface-color)',
          tabColor: 'var(--disabled)',
          tabActiveColor: 'var(--appellation)',
          tabBorderColor: 'var(--disabled)',
          tabHoverBorderColor: 'var(--hover)',
          tabActiveBorderColor: 'var(--active)',
          tabpanelBackground: 'var(--surface-color)',
        },
        dark: {
          tablistBackground: 'var(--grey-900)',
          tabBackground: 'var(--surface-color)',
          tabHoverBackground: 'var(--surface-color)',
          tabActiveBackground: 'var(--surface-color)',
          tabColor: 'var(--disabled)',
          tabActiveColor: 'var(--p-surface-0)',
          tabBorderColor: 'var(--grey-500)',
          tabHoverBorderColor: 'var(--hover)',
          tabActiveBorderColor: 'var(--active)',
          tabpanelBackground: 'var(--surface-color)',
        }
      }
    },
    togglebutton: {
      padding: 'var(--button-padding)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          uncheckedBackground: 'var(--surface-color)',
          checkedBackground: 'var(--primary-color)',
          checkedBorderColor: 'var(--link)',
          checkedColor: 'var(--neutral-color)',
          borderColor: 'var(--hover)',
        },
        dark: {
          color: 'var(--link)',
          background: 'var(--surface-color)',
          checkedBackground: 'var(--link)',
          checkedBorderColor: 'var(--link)',
          checkedColor: 'var(--grey-900)',
          borderColor: 'var(--link)',
        }
      }
    },
    toggleswitch: {
      height: '1.313rem',
      width: '2.188rem',
      handleSize: '1rem',
      colorScheme: {
        light: {
          background: 'var(--secondary-color)',
          hoverBackground: 'var(--hover)',
          checkedBackground: 'var(--link)',
          checkedHoverBackground: 'var(--hover)',
          handleBackground: 'var(--p-surface-0)',
          handleCheckedBackground: 'var(--p-surface-0)',
          handleCheckedHoverBackground: 'var(--p-surface-0)',

        },
        dark: {
          background: 'var(--secondary-color)',
          hoverBackground: 'var(--hover)',
          checkedBackground: 'var(--link)',
          checkedHoverBackground: 'var(--hover)',
          handleBackground: 'var(--p-surface-0)',
          handleCheckedBackground: 'var(--p-surface-0)',
          handleCheckedHoverBackground: 'var(--p-surface-0)',
        }
      }
    },
    accordion: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          headerBackground: 'var(--surface-color)',
          headerHoverBackground: 'var(--hover-contrast)',
          headerActiveBorderColor: 'var(--link)',
          headerColor: 'var(--text-color)',
          contentBackground: 'var(--surface-color)',
          contentBorderColor: 'var(--link)',
        },
        dark: {
          headerBackground: 'var(--grey-900)',
          headerHoverBackground: 'var(--grey-800)',
          headerActiveBorderColor: 'var(--link)',
          headerColor: 'var(--text-color)',
          contentBackground: 'var(--grey-900)',
          contentBorderColor: 'var(--link)',
        }
      }
    },
    autocomplete: {
      borderRadius: 'var(--radius-sm)',
      paddingY: 'var(--space-xs)',
      paddingX: 'var(--space-sm)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          borderColor: 'var(--link)',
          hoverBorderColor: 'var(--hover)',
          focusBorderColor: 'var(--active)',
          focusRingShadow: 'var(--focus-ring-shadow)',
          dropdownBackground: 'var(--surface-color)',
          itemHoverBackground: 'var(--hover-contrast)',
        },
        dark: {
          background: 'var(--surface-color)',
          borderColor: 'var(--link)',
          hoverBorderColor: 'var(--hover)',
          focusBorderColor: 'var(--active)',
          focusRingShadow: 'var(--focus-ring-shadow)',
          dropdownBackground: 'var(--grey-950)',
          itemHoverBackground: 'var(--grey-800)',
          dropdownColor: 'var(--text-color)',
        }
      }
    },
    avatar: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--link)',
          textColor: 'var(--neutral-color)',
        },
        dark: {
          background: 'var(--link)',
          textColor: 'var(--grey-900)',
        }
      }
    },
    badge: {
      borderRadius: 'var(--radius-xl)',
      paddingX: 'var(--space-xs)',
      colorScheme: {
        light: {
          background: 'var(--link)',
          textColor: 'var(--neutral-color)',
        },
        dark: {
          background: 'var(--link)',
          textColor: 'var(--grey-900)',
        }
      }
    },
    breadcrumb: {
      paddingY: 'var(--space-xs)',
      paddingX: 'var(--space-sm)',
      colorScheme: {
        light: {
          background: 'var(--secondary-color)',
          separatorColor: 'var(--disabled)',
          itemColor: 'var(--text-color)',
          itemHoverColor: 'var(--link)',
          activeItemColor: 'var(--link)',
        },
        dark: {
          background: 'var(--grey-900)',
          separatorColor: 'var(--grey-600)',
          itemColor: 'var(--text-color)',
          itemHoverColor: 'var(--link)',
          activeItemColor: 'var(--link)',
        }
      }
    },
    card: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          color: 'var(--text-color)',
          borderColor: 'var(--grey-300)',
        },
        dark: {
          background: 'var(--grey-900)',
          color: 'var(--text-color)',
          borderColor: 'var(--grey-800)',
        }
      }
    },
    carousel: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          indicatorBackground: 'var(--grey-300)',
          indicatorActiveBackground: 'var(--link)',
          indicatorHoverBackground: 'var(--hover)',
          navIconColor: 'var(--link)',
          navIconHoverColor: 'var(--hover)',
        },
        dark: {
          indicatorBackground: 'var(--grey-700)',
          indicatorActiveBackground: 'var(--link)',
          indicatorHoverBackground: 'var(--hover)',
          navIconColor: 'var(--link)',
          navIconHoverColor: 'var(--hover)',
        }
      }
    },
    confirmdialog: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          headerBackground: 'var(--surface-color)',
          headerColor: 'var(--text-color)',
          contentColor: 'var(--text-color)',
          iconColor: 'var(--link)',
        },
        dark: {
          background: 'var(--grey-900)',
          headerBackground: 'var(--grey-900)',
          headerColor: 'var(--text-color)',
          contentColor: 'var(--text-color)',
          iconColor: 'var(--link)',
        }
      }
    },
    dialog: {
      root: {
        borderRadius: 'var(--radius-md)',
      },
      header: {
        padding: 'var(--space-md)',
      },
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          headerBackground: 'var(--surface-color)',
          headerColor: 'var(--text-color)',
          contentColor: 'var(--text-color)',
          closeIconColor: 'var(--text-color)',
          closeIconHoverColor: 'var(--link)',
        },
        dark: {
          background: 'var(--grey-900)',
          headerBackground: 'var(--grey-900)',
          headerColor: 'var(--text-color)',
          contentColor: 'var(--text-color)',
          closeIconColor: 'var(--text-color)',
          closeIconHoverColor: 'var(--link)',
        }
      }
    },
    divider: {
      colorScheme: {
        light: {
          color: 'var(--grey-300)',
          textColor: 'var(--text-color)',
        },
        dark: {
          color: 'var(--grey-700)',
          textColor: 'var(--text-color)',
        }
      }
    },
    fieldset: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          borderColor: 'var(--grey-300)',
          legendColor: 'var(--text-color)',
          toggleIconColor: 'var(--link)',
        },
        dark: {
          background: 'var(--grey-900)',
          borderColor: 'var(--grey-700)',
          legendColor: 'var(--text-color)',
          toggleIconColor: 'var(--link)',
        }
      }
    },
    fileupload: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          borderColor: 'var(--link)',
          hoverBackground: 'var(--hover-contrast)',
          hoverBorderColor: 'var(--hover)',
          iconColor: 'var(--link)',
        },
        dark: {
          background: 'var(--grey-900)',
          borderColor: 'var(--link)',
          hoverBackground: 'var(--grey-800)',
          hoverBorderColor: 'var(--hover)',
          iconColor: 'var(--link)',
        }
      }
    },
    inplace: {
      colorScheme: {
        light: {
          displayColor: 'var(--text-color)',
          displayHoverColor: 'var(--link)',
          displayHoverBackground: 'var(--hover-contrast)',
        },
        dark: {
          displayColor: 'var(--text-color)',
          displayHoverColor: 'var(--link)',
          displayHoverBackground: 'var(--grey-800)',
        }
      }
    },
    inputnumber: {
      borderRadius: 'var(--radius-sm)',
      paddingY: 'var(--space-xs)',
      paddingX: 'var(--space-sm)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          borderColor: 'var(--link)',
          hoverBorderColor: 'var(--hover)',
          focusBorderColor: 'var(--active)',
          buttonBackground: 'var(--surface-color)',
          buttonColor: 'var(--link)',
          buttonHoverBackground: 'var(--hover-contrast)',
          buttonHoverColor: 'var(--hover)',
        },
        dark: {
          background: 'var(--surface-color)',
          borderColor: 'var(--link)',
          hoverBorderColor: 'var(--hover)',
          focusBorderColor: 'var(--active)',
          buttonBackground: 'var(--grey-900)',
          buttonColor: 'var(--link)',
          buttonHoverBackground: 'var(--grey-800)',
          buttonHoverColor: 'var(--hover)',
        }
      }
    },
    listbox: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          borderColor: 'var(--link)',
          hoverBorderColor: 'var(--hover)',
          focusBorderColor: 'var(--active)',
          itemHoverBackground: 'var(--hover-contrast)',
          itemSelectedBackground: 'var(--link)',
          itemSelectedColor: 'var(--neutral-color)',
        },
        dark: {
          background: 'var(--grey-950)',
          borderColor: 'var(--link)',
          hoverBorderColor: 'var(--hover)',
          focusBorderColor: 'var(--active)',
          itemHoverBackground: 'var(--grey-800)',
          itemSelectedBackground: 'var(--link)',
          itemSelectedColor: 'var(--grey-900)',
        }
      }
    },
    megamenu: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          rootItemColor: 'var(--text-color)',
          rootItemHoverBackground: 'var(--hover-contrast)',
          rootItemHoverColor: 'var(--link)',
          rootItemActiveColor: 'var(--link)',
          submenuBackground: 'var(--surface-color)',
          submenuHeaderColor: 'var(--text-color)',
          submenuItemColor: 'var(--text-color)',
          submenuItemHoverBackground: 'var(--hover-contrast)',
          submenuItemHoverColor: 'var(--link)',
        },
        dark: {
          background: 'var(--grey-900)',
          rootItemColor: 'var(--text-color)',
          rootItemHoverBackground: 'var(--grey-800)',
          rootItemHoverColor: 'var(--link)',
          rootItemActiveColor: 'var(--link)',
          submenuBackground: 'var(--grey-900)',
          submenuHeaderColor: 'var(--text-color)',
          submenuItemColor: 'var(--text-color)',
          submenuItemHoverBackground: 'var(--grey-800)',
          submenuItemHoverColor: 'var(--link)',
        }
      }
    },
    menubar: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          itemColor: 'var(--text-color)',
          itemHoverBackground: 'var(--hover-contrast)',
          itemHoverColor: 'var(--link)',
          itemActiveColor: 'var(--link)',
          submenuBackground: 'var(--surface-color)',
          submenuItemColor: 'var(--text-color)',
          submenuItemHoverBackground: 'var(--hover-contrast)',
          submenuItemHoverColor: 'var(--link)',
        },
        dark: {
          background: 'var(--grey-900)',
          itemColor: 'var(--text-color)',
          itemHoverBackground: 'var(--grey-800)',
          itemHoverColor: 'var(--link)',
          itemActiveColor: 'var(--link)',
          submenuBackground: 'var(--grey-900)',
          submenuItemColor: 'var(--text-color)',
          submenuItemHoverBackground: 'var(--grey-800)',
          submenuItemHoverColor: 'var(--link)',
        }
      }
    },
    message: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          infoBackground: 'var(--blue-100)',
          infoColor: 'var(--blue-800)',
          infoBorderColor: 'var(--blue-200)',
          infoIconColor: 'var(--blue-600)',
          successBackground: 'var(--green-100)',
          successColor: 'var(--green-800)',
          successBorderColor: 'var(--green-200)',
          successIconColor: 'var(--green-600)',
          warnBackground: 'var(--yellow-100)',
          warnColor: 'var(--yellow-800)',
          warnBorderColor: 'var(--yellow-200)',
          warnIconColor: 'var(--yellow-600)',
          errorBackground: 'var(--red-100)',
          errorColor: 'var(--red-800)',
          errorBorderColor: 'var(--red-200)',
          errorIconColor: 'var(--red-600)',
          closeIconColor: 'var(--grey-600)',
          closeIconHoverColor: 'var(--grey-800)',
        },
        dark: {
          infoBackground: 'var(--blue-900)',
          infoColor: 'var(--blue-100)',
          infoBorderColor: 'var(--blue-800)',
          infoIconColor: 'var(--blue-400)',
          successBackground: 'var(--green-900)',
          successColor: 'var(--green-100)',
          successBorderColor: 'var(--green-800)',
          successIconColor: 'var(--green-400)',
          warnBackground: 'var(--yellow-900)',
          warnColor: 'var(--yellow-100)',
          warnBorderColor: 'var(--yellow-800)',
          warnIconColor: 'var(--yellow-400)',
          errorBackground: 'var(--red-900)',
          errorColor: 'var(--red-100)',
          errorBorderColor: 'var(--red-800)',
          errorIconColor: 'var(--red-400)',
          closeIconColor: 'var(--grey-400)',
          closeIconHoverColor: 'var(--grey-200)',
        }
      }
    },
    paginator: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          pageButtonBackground: 'transparent',
          pageButtonColor: 'var(--text-color)',
          pageButtonHoverBackground: 'var(--hover-contrast)',
          pageButtonActiveBackground: 'var(--link)',
          pageButtonActiveColor: 'var(--neutral-color)',
        },
        dark: {
          background: 'var(--grey-900)',
          pageButtonBackground: 'transparent',
          pageButtonColor: 'var(--text-color)',
          pageButtonHoverBackground: 'var(--grey-800)',
          pageButtonActiveBackground: 'var(--link)',
          pageButtonActiveColor: 'var(--grey-900)',
        }
      }
    },
    panel: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          headerBackground: 'var(--surface-color)',
          headerColor: 'var(--text-color)',
          contentColor: 'var(--text-color)',
          toggleIconColor: 'var(--link)',
        },
        dark: {
          background: 'var(--grey-900)',
          headerBackground: 'var(--grey-900)',
          headerColor: 'var(--text-color)',
          contentColor: 'var(--text-color)',
          toggleIconColor: 'var(--link)',
        }
      }
    },
    progressbar: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--grey-200)',
          valueBackground: 'var(--link)',
          valueColor: 'var(--neutral-color)',
        },
        dark: {
          background: 'var(--grey-800)',
          valueBackground: 'var(--link)',
          valueColor: 'var(--grey-900)',
        }
      }
    },
    radiobutton: {
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          checkedBackground: 'var(--link)',
          checkedBorderColor: 'var(--link)',
          hoverBorderColor: 'var(--hover)',
        },
        dark: {
          background: 'var(--grey-950)',
          checkedBackground: 'var(--link)',
          checkedBorderColor: 'var(--link)',
          hoverBorderColor: 'var(--hover)',
        }
      }
    },
    rating: {
      colorScheme: {
        light: {
          color: 'var(--grey-300)',
          activeColor: 'var(--link)',
          hoverColor: 'var(--hover)',
        },
        dark: {
          color: 'var(--grey-700)',
          activeColor: 'var(--link)',
          hoverColor: 'var(--hover)',
        }
      }
    },
    scrollpanel: {
      colorScheme: {
        light: {
          bar: {
            background: '{primary.500}',
            hoverBackground: 'var(--hover)',
          }
        },
        dark: {
          bar: {
            background: 'var(--grey-700)',
            hoverBackground: 'var(--grey-600)',
          }
        }
      }
    },
    slider: {
      colorScheme: {
        light: {
          background: 'var(--grey-300)',
          rangeBackground: 'var(--link)',
          handleBackground: 'var(--link)',
          handleBorderColor: 'var(--link)',
          handleHoverBackground: 'var(--hover)',
          handleHoverBorderColor: 'var(--hover)',
        },
        dark: {
          background: 'var(--grey-700)',
          rangeBackground: 'var(--link)',
          handleBackground: 'var(--link)',
          handleBorderColor: 'var(--link)',
          handleHoverBackground: 'var(--hover)',
          handleHoverBorderColor: 'var(--hover)',
        }
      }
    },
    splitbutton: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--link)',
          hoverBackground: 'var(--hover)',
          activeBackground: 'var(--active)',
          borderColor: 'var(--link)',
          hoverBorderColor: 'var(--hover)',
          activeBorderColor: 'var(--active)',
          textColor: 'var(--neutral-color)',
          menuBackground: 'var(--surface-color)',
          menuItemHoverBackground: 'var(--hover-contrast)',
          menuItemHoverColor: 'var(--link)',
        },
        dark: {
          background: 'var(--link)',
          hoverBackground: 'var(--hover)',
          activeBackground: 'var(--active)',
          borderColor: 'var(--link)',
          hoverBorderColor: 'var(--hover)',
          activeBorderColor: 'var(--active)',
          textColor: 'var(--grey-900)',
          menuBackground: 'var(--grey-900)',
          menuItemHoverBackground: 'var(--grey-800)',
          menuItemHoverColor: 'var(--link)',
        }
      }
    },
    steps: {
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          itemColor: 'var(--text-color)',
          itemBackground: 'var(--surface-color)',
          itemNumberBackground: 'var(--grey-300)',
          itemNumberColor: 'var(--text-color)',
          itemActiveBackground: 'var(--surface-color)',
          itemActiveColor: 'var(--link)',
          itemActiveNumberBackground: 'var(--link)',
          itemActiveNumberColor: 'var(--neutral-color)',
        },
        dark: {
          background: 'var(--grey-900)',
          itemColor: 'var(--text-color)',
          itemBackground: 'var(--grey-900)',
          itemNumberBackground: 'var(--grey-700)',
          itemNumberColor: 'var(--text-color)',
          itemActiveBackground: 'var(--grey-900)',
          itemActiveColor: 'var(--link)',
          itemActiveNumberBackground: 'var(--link)',
          itemActiveNumberColor: 'var(--grey-900)',
        }
      }
    },
    table: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          headerBackground: 'var(--surface-color)',
          headerColor: 'var(--text-color)',
          headerBorderColor: 'var(--grey-300)',
          bodyColor: 'var(--text-color)',
          bodyBorderColor: 'var(--grey-300)',
          rowHoverBackground: 'var(--hover-contrast)',
          rowSelectedBackground: 'var(--hover-contrast)',
          paginatorBackground: 'var(--surface-color)',
        },
        dark: {
          background: 'var(--grey-900)',
          headerBackground: 'var(--grey-900)',
          headerColor: 'var(--text-color)',
          headerBorderColor: 'var(--grey-700)',
          bodyColor: 'var(--text-color)',
          bodyBorderColor: 'var(--grey-700)',
          rowHoverBackground: 'var(--grey-800)',
          rowSelectedBackground: 'var(--grey-800)',
          paginatorBackground: 'var(--grey-900)',
        }
      }
    },
    tag: {
      borderRadius: 'var(--radius-xl)',
      paddingX: 'var(--space-xs)',
      paddingY: 'var(--space-xxs)',
      colorScheme: {
        light: {
          background: 'var(--link)',
          color: 'var(--neutral-color)',
          iconColor: 'var(--neutral-color)',
        },
        dark: {
          background: 'var(--link)',
          color: 'var(--grey-900)',
          iconColor: 'var(--grey-900)',
        }
      }
    },
    terminal: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--grey-900)',
          color: 'var(--p-surface-0)',
          promptColor: 'var(--link)',
        },
        dark: {
          background: 'var(--grey-950)',
          color: 'var(--p-surface-0)',
          promptColor: 'var(--link)',
        }
      }
    },
    toast: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          color: 'var(--text-color)',
          borderColor: 'var(--grey-300)',
          closeIconColor: 'var(--text-color)',
          closeIconHoverColor: 'var(--link)',
        },
        dark: {
          background: 'var(--grey-900)',
          color: 'var(--text-color)',
          borderColor: 'var(--grey-700)',
          closeIconColor: 'var(--text-color)',
          closeIconHoverColor: 'var(--link)',
        }
      }
    },
    toolbar: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          borderColor: 'var(--grey-300)',
          separatorColor: 'var(--grey-300)',
        },
        dark: {
          background: 'var(--grey-900)',
          borderColor: 'var(--grey-700)',
          separatorColor: 'var(--grey-700)',
        }
      }
    },
    tooltip: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--grey-900)',
          color: 'var(--p-surface-0)',
          arrowColor: 'var(--grey-900)',
        },
        dark: {
          background: 'var(--grey-950)',
          color: 'var(--p-surface-0)',
          arrowColor: 'var(--grey-950)',
        }
      }
    },
    tree: {
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          nodeColor: 'var(--text-color)',
          nodeHoverBackground: 'var(--hover-contrast)',
          nodeSelectedBackground: 'var(--link)',
          nodeSelectedColor: 'var(--neutral-color)',
          togglerColor: 'var(--text-color)',
        },
        dark: {
          background: 'var(--grey-900)',
          nodeColor: 'var(--text-color)',
          nodeHoverBackground: 'var(--grey-800)',
          nodeSelectedBackground: 'var(--link)',
          nodeSelectedColor: 'var(--grey-900)',
          togglerColor: 'var(--text-color)',
        }
      }
    },
    treetable: {
      borderRadius: 'var(--radius-sm)',
      colorScheme: {
        light: {
          background: 'var(--surface-color)',
          headerBackground: 'var(--surface-color)',
          headerColor: 'var(--text-color)',
          headerBorderColor: 'var(--grey-300)',
          bodyColor: 'var(--text-color)',
          bodyBorderColor: 'var(--grey-300)',
          rowHoverBackground: 'var(--hover-contrast)',
          rowSelectedBackground: 'var(--hover-contrast)',
          togglerColor: 'var(--text-color)',
        },
        dark: {
          background: 'var(--grey-900)',
          headerBackground: 'var(--grey-900)',
          headerColor: 'var(--text-color)',
          headerBorderColor: 'var(--grey-700)',
          bodyColor: 'var(--text-color)',
          bodyBorderColor: 'var(--grey-700)',
          rowHoverBackground: 'var(--grey-800)',
          rowSelectedBackground: 'var(--grey-800)',
          togglerColor: 'var(--text-color)',
        }
      }
    }
  }
}
export const DSINAPreset = definePreset(Lara, INA_DESIGN_SYSTEM_PRIME_PRESET)
