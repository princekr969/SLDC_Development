const baseURL = '/api';

const loginHandler = async (
  email: string,
  password: string,
  captchaToken: string | null
) => {
  try {
    let statusCode;
    let isAdmin;
    let zone_id;

    await fetch(`${baseURL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: email,
        password: password,
        captchaToken: captchaToken,
      }),
      credentials: 'include',
    })
      .then((res) => {
        statusCode = res.status;
        return res.json();
      })
      .then((res) => {
        isAdmin = res.admin;
        zone_id = res.zone_id;
      });

    return {
      status: statusCode,
      isAdmin: isAdmin,
      zone_id: zone_id,
    };
  } catch (err) {
    console.error(err);
    // If an error occurs, return an object with status set to 500 and token set to null
    return {
      status: 500,
    };
  }
};

const verifyToken = async () => {
  // get token from cookies
  const token = document.cookie
    .split(';')
    .filter((c) => c.trim().startsWith('token'))[0]
    .trim();
  console.log(token);
  let info = null;

  await fetch(`${baseURL}/auth/verify`, {
    mode: 'cors',
    method: 'GET',
    headers: {
      Authorization: token,
    },
  })
    .then((res) => {
      if (res.status === 200) {
        return res.json();
      }

      return null;
    })
    .then((res) => {
      info = res;
    });

  return info;
};

export { loginHandler, verifyToken };
