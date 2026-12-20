import os
import unittest

class ThemeTokensAndConfigTestCase(unittest.TestCase):
    """Verifies that canonical light (Sunset Warm) and dark (Twilight Midnight) theme tokens are preserved."""

    def setUp(self):
        self.base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        self.css_path = os.path.join(self.base_dir, 'frontend', 'src', 'styles', 'index.css')
        self.tailwind_path = os.path.join(self.base_dir, 'frontend', 'tailwind.config.js')
        self.context_path = os.path.join(self.base_dir, 'frontend', 'src', 'context', 'ThemeContext.tsx')
        self.public_index = os.path.join(self.base_dir, 'public', 'index.html')

    def test_sunset_warm_light_theme_tokens_preserved(self):
        with open(self.css_path, 'r', encoding='utf-8') as f:
            css_content = f.read()

        # Light canvas background
        self.assertIn('#fcfbfa', css_content)
        # Primary warm terracotta
        self.assertIn('#c25e1a', css_content)
        # Accent amber
        self.assertIn('#d97706', css_content)
        # Primary light tint
        self.assertIn('#fef4ec', css_content)

    def test_dark_mode_tokens_preserved(self):
        with open(self.css_path, 'r', encoding='utf-8') as f:
            css_content = f.read()

        # Dark canvas
        self.assertIn('#080c14', css_content)
        # Dark surface
        self.assertIn('#0e1522', css_content)
        # Dark elevated surface
        self.assertIn('#151f32', css_content)
        # Dark primary/host amber
        self.assertIn('#f59e0b', css_content)

    def test_tailwind_config_semantic_tokens(self):
        with open(self.tailwind_path, 'r', encoding='utf-8') as f:
            tw_content = f.read()

        self.assertIn('primary:', tw_content)
        self.assertIn('accent:', tw_content)
        self.assertIn('brand:', tw_content)
        self.assertIn('var(--color-primary)', tw_content)
        self.assertIn('var(--color-accent)', tw_content)

    def test_theme_context_supports_light_and_dark(self):
        with open(self.context_path, 'r', encoding='utf-8') as f:
            tc_content = f.read()

        self.assertIn("'dark' | 'light'", tc_content)
        self.assertIn('spaceloop-theme', tc_content)
        self.assertIn('toggleTheme', tc_content)

    def test_public_build_distribution_synced(self):
        self.assertTrue(os.path.exists(self.public_index))
        public_assets = os.path.join(self.base_dir, 'public', 'assets')
        self.assertTrue(os.path.isdir(public_assets))
        files = os.listdir(public_assets)
        has_js = any(f.endswith('.js') for f in files)
        has_css = any(f.endswith('.css') for f in files)
        self.assertTrue(has_js, "Public assets missing compiled JS bundle")
        self.assertTrue(has_css, "Public assets missing compiled CSS bundle")

if __name__ == '__main__':
    unittest.main()
