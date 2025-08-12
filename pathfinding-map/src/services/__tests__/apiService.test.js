import apiService, { APIError } from '../apiService';

// Mock fetch globally
global.fetch = jest.fn();

describe('APIService', () => {
  beforeEach(() => {
    fetch.mockClear();
    console.log = jest.fn();
    console.error = jest.fn();
  });

  afterEach(() => {
    jest.clearAllTimers();
  });

  describe('makeRequest', () => {
    it('should make successful GET request', async () => {
      const mockResponse = {
        success: true,
        data: { test: 'data' },
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: {
          get: jest.fn().mockReturnValue('application/json'),
        },
        json: jest.fn().mockResolvedValue(mockResponse),
      });

      const result = await apiService.get('/test');

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/test'),
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      );
      expect(result).toEqual(mockResponse);
    });

    it('should make successful POST request with data', async () => {
      const mockResponse = {
        success: true,
        data: { id: 1 },
      };
      const postData = { name: 'test' };

      fetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        headers: {
          get: jest.fn().mockReturnValue('application/json'),
        },
        json: jest.fn().mockResolvedValue(mockResponse),
      });

      const result = await apiService.post('/test', postData);

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/test'),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(postData),
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      );
      expect(result).toEqual(mockResponse);
    });

    it('should handle API error responses', async () => {
      const errorResponse = {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input',
          details: ['Field is required'],
        },
      };

      fetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        headers: {
          get: jest.fn().mockReturnValue('application/json'),
        },
        json: jest.fn().mockResolvedValue(errorResponse),
      });

      await expect(apiService.get('/test')).rejects.toThrow(APIError);
      await expect(apiService.get('/test')).rejects.toMatchObject({
        message: 'Invalid input',
        code: 'VALIDATION_ERROR',
        status: 400,
        details: ['Field is required'],
      });
    });

    it('should handle network errors', async () => {
      fetch.mockRejectedValueOnce(new TypeError('Network request failed'));

      await expect(apiService.get('/test')).rejects.toThrow(APIError);
      await expect(apiService.get('/test')).rejects.toMatchObject({
        code: 'NETWORK_ERROR',
        message: 'Network error - please check your connection',
      });
    });

    it('should handle timeout errors', async () => {
      // Mock a request that never resolves to simulate timeout
      fetch.mockImplementationOnce(() => new Promise(() => {}));

      // Use fake timers to control timeout
      jest.useFakeTimers();

      const requestPromise = apiService.get('/test');

      // Fast-forward time to trigger timeout
      jest.advanceTimersByTime(31000);

      await expect(requestPromise).rejects.toThrow(APIError);
      await expect(requestPromise).rejects.toMatchObject({
        code: 'TIMEOUT_ERROR',
        message: 'Request timeout - please check your connection',
      });

      jest.useRealTimers();
    });

    it('should retry on server errors', async () => {
      // First two calls fail with 500, third succeeds
      fetch
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          headers: {
            get: jest.fn().mockReturnValue('application/json'),
          },
          json: jest.fn().mockResolvedValue({
            error: { message: 'Server error' },
          }),
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          headers: {
            get: jest.fn().mockReturnValue('application/json'),
          },
          json: jest.fn().mockResolvedValue({
            error: { message: 'Server error' },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          headers: {
            get: jest.fn().mockReturnValue('application/json'),
          },
          json: jest.fn().mockResolvedValue({
            success: true,
            data: { test: 'success' },
          }),
        });

      const result = await apiService.get('/test');

      expect(fetch).toHaveBeenCalledTimes(3);
      expect(result).toEqual({
        success: true,
        data: { test: 'success' },
      });
    }, 10000);

    it('should not retry on client errors', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        headers: {
          get: jest.fn().mockReturnValue('application/json'),
        },
        json: jest.fn().mockResolvedValue({
          error: { message: 'Bad request' },
        }),
      });

      await expect(apiService.get('/test')).rejects.toThrow(APIError);
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('should handle non-JSON responses', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: {
          get: jest.fn().mockReturnValue('text/plain'),
        },
        text: jest.fn().mockResolvedValue('Plain text response'),
      });

      const result = await apiService.get('/test');

      expect(result).toEqual({
        message: 'Plain text response',
      });
    }, 10000);
  });

  describe('HTTP methods', () => {
    beforeEach(() => {
      fetch.mockResolvedValue({
        ok: true,
        status: 200,
        headers: {
          get: jest.fn().mockReturnValue('application/json'),
        },
        json: jest.fn().mockResolvedValue({ success: true }),
      });
    });

    it('should make GET request with query parameters', async () => {
      await apiService.get('/test', { param1: 'value1', param2: 'value2' });

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/test?param1=value1&param2=value2'),
        expect.objectContaining({
          method: 'GET',
        })
      );
    });

    it('should make POST request', async () => {
      const data = { test: 'data' };
      await apiService.post('/test', data);

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/test'),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(data),
        })
      );
    });

    it('should make PUT request', async () => {
      const data = { test: 'data' };
      await apiService.put('/test', data);

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/test'),
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify(data),
        })
      );
    });

    it('should make DELETE request', async () => {
      await apiService.delete('/test');

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/test'),
        expect.objectContaining({
          method: 'DELETE',
        })
      );
    });
  });
});

describe('APIError', () => {
  it('should create APIError with all properties', () => {
    const error = new APIError('Test message', 'TEST_CODE', 400, {
      detail: 'test',
    });

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(APIError);
    expect(error.name).toBe('APIError');
    expect(error.message).toBe('Test message');
    expect(error.code).toBe('TEST_CODE');
    expect(error.status).toBe(400);
    expect(error.details).toEqual({ detail: 'test' });
  });
});
