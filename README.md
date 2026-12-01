# Payload CMS Media Plugin

Payload CMS Media Plugin adds stock image and video search to the Payload Admin interface. Search Unsplash, Pexels, Pixabay and Openverse, apply provider-specific filters, preview results, and import selected media into upload collections.

![Stock image selection](https://github.com/user-attachments/assets/f5e62ede-11d9-4d93-9510-9d9dda73dae7)

![Stock video selection](https://github.com/user-attachments/assets/4a1e0a7a-f593-45c4-a4c3-4b9325569a52)

## Compatibility

The plugin maintains two release lines, with Payload CMS v4 as the primary release and Payload CMS v3 maintained separately.

| Payload CMS | Plugin version | Release branch | npm dist-tag |
| ----------- | -------------- | -------------- | ------------ |
| v4          | 2.x and later  | `main`         | `latest`     |
| v3          | 1.x            | `payload-v3`   | `payload-v3` |

Install the release matching your Payload version. The `latest` tag targets Payload v4 after the v4 release is published.

## Installation

### Payload CMS v4

Install the latest release.

```sh
pnpm add @rubixstudios/payload-media
```

### Payload CMS v3

Install from the dedicated v3 release channel.

```sh
pnpm add @rubixstudios/payload-media@payload-v3
```

## Configuration

Register the plugin in `payload.config.ts`. The following options apply to the updated Payload v4 release.

```typescript
import { buildConfig } from 'payload'
import { mediaPlugin } from '@rubixstudios/payload-media'

export default buildConfig({
  plugins: [
    mediaPlugin({
      pexels: process.env.API_KEY_PEXELS,
      pixabay: process.env.API_KEY_PIXABAY,
      unsplash: process.env.API_KEY_UNSPLASH,
      openverse: true,
      collections: ['media'],
      attribution: true,
    }),
  ],
})
```

| Option        | Default                | Description                                                                          |
| ------------- | ---------------------- | ------------------------------------------------------------------------------------ |
| `pexels`      | Disabled               | Pexels API key                                                                       |
| `pixabay`     | Disabled               | Pixabay API key                                                                      |
| `unsplash`    | Disabled               | Unsplash access key                                                                  |
| `openverse`   | `false`                | Enable Openverse images and optional application registration                        |
| `collections` | All upload collections | Slugs receiving the media search control                                             |
| `attribution` | `false`                | Add editable `mediaAttribution` metadata to selected collections                     |
| `access`      | Admin auth collection  | Custom Payload access function returning a boolean                                   |
| `rateLimit`   | Unset                  | Optional callback receiving `{ req, provider, operation }`; return `false` to reject |
| `disabled`    | `false`                | Disable plugin registration                                                          |

## Openverse

Enable `openverse: true` to search anonymously immediately. Select **Connect Openverse** in the media drawer to register an application using the signed-in administrator's email address. Verify the email sent by Openverse to unlock higher limits.

The application is shared across authorised users. Credentials are encrypted using AES-256-GCM and persisted in the hidden `payload-media-credentials` collection. OAuth tokens are cached in server memory and renewed automatically. No extra environment variables are required.

Existing application credentials can be configured directly, without automatic registration:

```typescript
openverse: {
  clientId: process.env.OPENVERSE_CLIENT_ID!,
  clientSecret: process.env.OPENVERSE_CLIENT_SECRET!,
},
```

For automatic registration, an optional `encryptionSecret` can replace the Payload secret. Keep it consistent across replicas and backups. Changing or losing the key prevents decryption of stored credentials.

A unique database index on the internal collection's `key` field is required before registration. If registration fails after the reservation is created, the plugin deliberately retains the reservation to prevent duplicate external applications. Review the provider state before resetting it or configuring existing credentials.

## Provider keys

- [Unsplash Developers](https://unsplash.com/developers)
- [Pexels API](https://www.pexels.com/api/)
- [Pixabay API](https://pixabay.com/api/docs/)
- [Openverse API](https://api.openverse.org/v1/)

Keep credentials server-side. For Unsplash, use the application's access key rather than its secret key.

## Features

- Search images from four providers and videos from Pexels and Pixabay.
- Browse results, filter by provider and licence, and import through Payload's upload controls.
- Optional creator, source and licensing metadata saved with the upload document.
- Administrator access by default, custom access policies and rate limiting.
- Unsplash download tracking before selection, with failure feedback.

## Upgrade notes

The updated release defaults to the configured admin authentication collection. Custom access functions must return `true` for authenticated users. Download tracking now uses `POST /api/providers/unsplash/track-download` with a JSON `url` property. Search responses are no longer persisted in browser storage across sessions.

Regenerate the admin import map and Payload types. SQL adapters require a migration when enabling automatic Openverse registration or attribution fields. Verify the unique registration index before connecting Openverse.

Remote imports continue to use Payload's native upload controls. Configure `pasteURL.allowList` for trusted sources when server-side fetching is required; never allow unrestricted external fetching. Openverse indexes multiple source hosts, so some assets may require manual download or a trusted allowlist entry. Review attribution when replacing an existing file.

## Usage and liability

Media availability, licensing, attribution, and permitted uses depend on the source provider. Review the applicable provider terms and licence conditions before using imported assets.

Rubix Studios, its developers, and contributors bear no responsibility for how imported media is used.

## Support

For support or enquiries, contact [Rubix Studios](https://rubixstudios.com.au) or [rubixvi on LinkedIn](https://www.linkedin.com/in/rubixvi/). You can also [open an issue on GitHub](https://github.com/rubix-studios-pty-ltd/payload-media/issues).

## License

Distributed under the [MIT License](LICENSE).

## Author

[Rubix Studios](https://rubixstudios.com.au)

## Acknowledgments

This project is an independent implementation derived from [PayloadBites' Image Search](https://github.com/rilrom/payload-bites/tree/main/packages/image-search) by [Riley Langbein](https://github.com/rilrom), extended with provider-specific filters, video support, and Windows compatibility improvements.
